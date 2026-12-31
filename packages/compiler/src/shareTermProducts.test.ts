import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "./index";

interface IBranchSpec {
  readonly length: number;
  readonly baseRadius: number;
  readonly tipRadius: number;
}

function port(x: number, y: number, z: number): IAutoMoviePartPort {
  return {
    frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
    accepts: "both",
  };
}

function ref(use: string, name: string): IAutoMoviePartRef {
  return { use, name };
}

function tubeLeaf(
  length: number,
  baseRadius: number,
  tipRadius: number,
  ports: Readonly<Record<string, IAutoMoviePartPort>>,
): IAutoMoviePart {
  return {
    type: "leaf",
    element: {
      shape: {
        type: "tube",
        segments: 16,
        stations: [
          { y: 0, outer: baseRadius },
          { y: length, outer: tipRadius },
        ],
      },
      color: "#7a6a58",
      roughness: 0.6,
      weight: { type: "density", kgPerM3: 650 },
    },
    ports,
  };
}

function makeAntler(
  id: string,
  stemLength: number,
  branches: readonly IBranchSpec[],
): IAutoMoviePartModel {
  const stemBaseRadius: number = 0.03;
  const stemTipRadius: number = 0.015;
  const stemPorts: Record<string, IAutoMoviePartPort> = {
    origin: port(0, 0, 0),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};

  for (let i: number = 0; i < branches.length; ++i) {
    const branch: IBranchSpec = branches[i]!;
    const y: number = ((i + 1) * stemLength) / (branches.length + 1);
    const portName: string = `socket${i}`;
    const useName: string = `branch${i}`;
    stemPorts[portName] = port(0, y, stemBaseRadius);
    uses[useName] = {
      part: tubeLeaf(branch.length, branch.baseRadius, branch.tipRadius, {
        root: port(0, 0, 0),
      }),
    };
    joins[`attach${i}`] = {
      type: "fixed",
      from: ref("stem", portName),
      to: ref(useName, "root"),
    };
  }

  uses.stem = {
    part: tubeLeaf(stemLength, stemBaseRadius, stemTipRadius, stemPorts),
  };

  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "assembly",
        base: "stem",
        uses,
        joins,
        ports: { origin: ref("stem", "origin") },
      },
    },
  };
}

describe("partModel.forms sharing across equal branch terms (#8852)", (): void => {
  test.each([8, 16] as const)(
    "executes partModel.forms once per distinct branch + stem at %i equal inline branches and invalidates only changed shapes (#8852)",
    (branchCount): void => {
      const baseBranch: IBranchSpec = {
        length: 0.18,
        baseRadius: 0.012,
        tipRadius: 0.004,
      };
      const equalBranches: readonly IBranchSpec[] = Array.from(
        { length: branchCount },
        (): IBranchSpec => baseBranch,
      );
      const antlerRef = {
        type: "reference" as const,
        target: "part-model" as const,
        id: "t8852-antler",
      };
      const twinRef = {
        type: "reference" as const,
        target: "part-model" as const,
        id: "t8852-antler-twin",
      };

      const execs: string[] = [];
      const count = (name: string): number =>
        execs.filter((eventName) => eventName === name).length;

      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") execs.push(name);
        },
      });

      assert.ok(
        compiler.parts.replace([
          makeAntler("t8852-antler", 0.4, equalBranches),
          makeAntler("t8852-antler-twin", 0.52, equalBranches),
        ]).success,
      );

      // 1. Cold inline assembly (1 stem + N equal branches): 1 compile, 2 partModel.forms
      //    (1 stem + 1 branch), independent of N = 8 or 16 and separate from #8844 template compiles.
      execs.length = 0;
      const coldExtent = compiler.model.product(antlerRef, { type: "restExtent" });
      assert.ok(
        coldExtent.success && coldExtent.value !== null,
        JSON.stringify(coldExtent.success ? null : coldExtent.errors),
      );
      assert.equal(count("partModel.compile"), 1);
      assert.equal(count("partModel.forms"), 2);

      // Scene and properties reuse the same compiled forms with zero extra partModel.forms work.
      execs.length = 0;
      const coldScene = compiler.model.product(antlerRef, { type: "scene" });
      const coldProps = compiler.model.product(antlerRef, { type: "properties" });
      assert.ok(coldScene.success && coldProps.success);
      assert.equal(count("partModel.forms"), 0);
      assert.equal(coldScene.value.parts.length, 1 + branchCount);

      using freshCold = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(
        freshCold.parts.replace([makeAntler("t8852-antler", 0.4, equalBranches)]).success,
      );
      assert.deepEqual(
        coldExtent,
        freshCold.model.product(antlerRef, { type: "restExtent" }),
      );
      assert.deepEqual(
        coldProps,
        freshCold.model.product(antlerRef, { type: "properties" }),
      );

      // Warm repeat performs zero executions.
      execs.length = 0;
      const warmExtent = compiler.model.product(antlerRef, { type: "restExtent" });
      assert.deepEqual(warmExtent, coldExtent);
      assert.equal(execs.length, 0);

      // 2. Separate assembly with a new stem length and the same N equal branches:
      //    compiles once (`partModel.compile === 1`) while executing ONLY 1 new stem form
      //    (`partModel.forms === 1`, 0 branch form builds across all N branches).
      execs.length = 0;
      const twinExtent = compiler.model.product(twinRef, { type: "restExtent" });
      assert.ok(twinExtent.success && twinExtent.value !== null);
      assert.equal(count("partModel.compile"), 1);
      assert.equal(count("partModel.forms"), 1);

      // 3. Legitimate invalidation (single branch shape edit):
      //    rebuilds ONLY the 1 changed branch form (`partModel.forms === 1`), leaving
      //    the stem and N - 1 unchanged branches cached.
      const editedBranches: readonly IBranchSpec[] = equalBranches.map(
        (branch, index): IBranchSpec =>
          index === branchCount - 1
            ? { ...branch, length: 0.28 }
            : branch,
      );
      assert.ok(
        compiler.parts.update(makeAntler("t8852-antler", 0.4, editedBranches)).success,
      );
      execs.length = 0;
      const branchEditedExtent = compiler.model.product(antlerRef, { type: "restExtent" });
      const branchEditedProps = compiler.model.product(antlerRef, { type: "properties" });
      assert.ok(
        branchEditedExtent.success &&
          branchEditedExtent.value !== null &&
          branchEditedProps.success,
      );
      assert.equal(count("partModel.compile"), 1);
      assert.equal(count("partModel.forms"), 1);
      assert.notDeepEqual(branchEditedExtent.value, coldExtent.value);

      using freshBranchEdited = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(
        freshBranchEdited.parts.replace([
          makeAntler("t8852-antler", 0.4, editedBranches),
        ]).success,
      );
      assert.deepEqual(
        branchEditedExtent,
        freshBranchEdited.model.product(antlerRef, { type: "restExtent" }),
      );
      assert.deepEqual(
        branchEditedProps,
        freshBranchEdited.model.product(antlerRef, { type: "properties" }),
      );

      // 4. Legitimate invalidation (stem shape edit only):
      //    rebuilds ONLY the 1 changed stem form (`partModel.forms === 1`), leaving all N branches cached.
      assert.ok(
        compiler.parts.update(makeAntler("t8852-antler", 0.62, editedBranches)).success,
      );
      execs.length = 0;
      const stemEditedExtent = compiler.model.product(antlerRef, { type: "restExtent" });
      assert.ok(stemEditedExtent.success && stemEditedExtent.value !== null);
      assert.equal(count("partModel.compile"), 1);
      assert.equal(count("partModel.forms"), 1);
      assert.notDeepEqual(stemEditedExtent.value, branchEditedExtent.value);

      // 5. Revert to original equal branch + stem declaration reuses cached forms (`partModel.forms === 0`).
      assert.ok(
        compiler.parts.update(makeAntler("t8852-antler", 0.4, equalBranches)).success,
      );
      execs.length = 0;
      const revertedExtent = compiler.model.product(antlerRef, { type: "restExtent" });
      const revertedProps = compiler.model.product(antlerRef, { type: "properties" });
      assert.deepEqual(revertedExtent, coldExtent);
      assert.deepEqual(revertedProps, coldProps);
      assert.equal(count("partModel.forms"), 0);

      // 6. Positive scaling control: N distinct branch shapes execute 1 + N partModel.forms
      //    under a single partModel.compile (9 at N = 8, 17 at N = 16).
      const distinctBranches: readonly IBranchSpec[] = Array.from(
        { length: branchCount },
        (_, i): IBranchSpec => ({
          ...baseBranch,
          length: 0.14 + i * 0.01,
        }),
      );
      const distinctExecs: string[] = [];
      using distinctCompiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") distinctExecs.push(name);
        },
      });
      assert.ok(
        distinctCompiler.parts.replace([
          makeAntler("t8852-antler", 0.4, distinctBranches),
        ]).success,
      );
      const distinctExtent = distinctCompiler.model.product(antlerRef, {
        type: "restExtent",
      });
      assert.ok(distinctExtent.success && distinctExtent.value !== null);
      assert.equal(
        distinctExecs.filter((name) => name === "partModel.compile").length,
        1,
      );
      assert.equal(
        distinctExecs.filter((name) => name === "partModel.forms").length,
        1 + branchCount,
      );
    },
  );
});
