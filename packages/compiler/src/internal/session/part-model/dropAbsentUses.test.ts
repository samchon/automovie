import type {
  IAutoMovieModelCoupling,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { bindPartTree } from "./bindPartTree";
import { dropAbsentUses } from "./dropAbsentUses";
import type { IPartModelSource } from "./IPartModelSource";

const PORT = { frame: { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const }, accepts: "both" as const };
const SITE = (z: number) => ({
  frame: { xyz: [0, 0, z] as const, xyzw: [0, 0, 0, 1] as const },
  surface: { type: "point" as const },
});

function leaf(
  sites?: IAutoMoviePartLeaf["sites"],
  ports: IAutoMoviePartLeaf["ports"] = {
    a: PORT,
    b: { frame: { xyz: [0.15, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
  },
): IAutoMoviePartLeaf {
  return {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      weight: { type: "measured", kg: 1 },
    },
    ports,
    ...(sites ? { sites } : {}),
  };
}

function makeModel(options: {
  readonly id: string;
  readonly parentHasX: boolean;
  readonly childHasX: boolean;
  readonly parentBeforeChild: boolean;
  readonly anchorContact?: string;
}): IAutoMoviePartModel {
  const childPart = leaf({
    x: { ...SITE(0.05), when: { axis: "childX", option: "on" } },
    keep: SITE(0.02),
  });
  const basePart = leaf({
    x: { ...SITE(0.08), when: { axis: "parentX", option: "on" } },
    keep: SITE(0.01),
  });
  const armPart = leaf({ tip: SITE(0.05) });
  const uses: IAutoMoviePartAssembly["uses"] = options.parentBeforeChild
    ? { base: { part: basePart }, child: { part: childPart }, arm: { part: armPart } }
    : { child: { part: childPart }, arm: { part: armPart }, base: { part: basePart } };
  const coupling: IAutoMovieModelCoupling = {
    type: "linkage",
    id: "link",
    leader: { of: "drive" },
    follower: { of: "follow" },
    point: { part: "child", contact: options.anchorContact ?? "x" },
    against: { part: "arm", contact: "tip" },
  };
  const assembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "base",
    uses,
    joins: {
      drive: {
        type: "hinge",
        from: { use: "base", name: "a" },
        to: { use: "arm", name: "a" },
        range: [0, 45],
      },
      follow: {
        type: "hinge",
        from: { use: "base", name: "b" },
        to: { use: "child", name: "a" },
        range: [-45, 45],
      },
    },
    sites: options.parentBeforeChild
      ? { x: { use: "base", name: "x" }, childKeep: { use: "child", name: "keep" } }
      : { childKeep: { use: "child", name: "keep" }, x: { use: "base", name: "x" } },
    controls: { drive: { joint: "drive" }, follow: { joint: "follow" } },
    rig: { couplings: [coupling] },
  };
  return {
    type: "part-model",
    id: options.id,
    root: {
      part: assembly,
      draw: {
        family: "scope-test",
        units: {},
        seed: 1,
        choices: {
          parentX: { value: options.parentHasX ? "on" : "off", options: { on: {}, off: {} } },
          childX: { value: options.childHasX ? "on" : "off", options: { on: {}, off: {} } },
        },
      },
    },
  };
}

describe("dropAbsentUses anchor scope pruning", () => {
  test("prunes a contact in the scope of its use", () => {
    // Direct unit check on dropAbsentUses:
    // 1. Parent drops `x` while child keeps `x`: anchor on `child` MUST survive.
    // 2. Child drops `x` while parent keeps `x`: anchor on `child` MUST be pruned.
    const directAssembly: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "base",
      uses: {
        base: { part: leaf({ x: SITE(0.08) }) },
        child: { part: leaf({ x: SITE(0.05) }) },
        arm: { part: leaf({ tip: SITE(0.05) }) },
      },
      joins: {
        drive: { type: "hinge", from: { use: "base", name: "b" }, to: { use: "child", name: "a" }, range: [0, 60] },
        follow: { type: "hinge", from: { use: "base", name: "a" }, to: { use: "arm", name: "a" }, range: [0, 60] },
      },
      sites: { x: { use: "base", name: "x" } },
      rig: {
        couplings: [
          {
            type: "linkage",
            id: "onChild",
            leader: { of: "drive" },
            follower: { of: "follow" },
            point: { part: "child", contact: "x" },
            against: { part: "arm", contact: "tip" },
          },
        ],
      },
    };
    const parentDroppedOnly = dropAbsentUses(directAssembly, {
      uses: new Set(),
      joints: new Set(),
      sites: new Set(["x"]),
      channels: new Set(),
      lines: new Set(),
      lights: new Set(),
      childSites: new Map([["base", new Set(["x"])]]),
    });
    assert.deepEqual(
      parentDroppedOnly.rig?.couplings?.map((c) => c.id),
      ["onChild"],
      "Dropping `x` in the parent must keep the anchor on `child`",
    );

    const childDroppedOnly = dropAbsentUses(
      {
        ...directAssembly,
        uses: {
          ...directAssembly.uses,
          child: { part: leaf({}) },
        },
      },
      {
        uses: new Set(),
        joints: new Set(),
        sites: new Set(),
        channels: new Set(),
        lines: new Set(),
        lights: new Set(),
        childSites: new Map([["child", new Set(["x"])]]),
      },
    );
    assert.deepEqual(
      childDroppedOnly.rig?.couplings?.map((c) => c.id),
      [],
      "Dropping `x` in `child` must prune the anchor on `child` even while parent keeps `x`",
    );

    // End-to-end compiler checks across both declaration orders, edits and undo:
    for (const parentBeforeChild of [true, false]) {
      using compiler = new AutoMovieCompiler();
      using fresh = new AutoMovieCompiler({ capacity: 0 });

      // A. Parent drops `x`, child keeps `x`: coupling MUST remain active and succeed.
      const keepOnChild = makeModel({
        id: "mech",
        parentHasX: false,
        childHasX: true,
        parentBeforeChild,
      });
      assert.ok(compiler.parts.replace([keepOnChild]).success);
      const keptPrepared = compiler.parts.prepare("mech", { ports: [], controls: ["drive", "follow"] });
      assert.ok(keptPrepared.success, JSON.stringify(keptPrepared.success ? null : keptPrepared.errors));
      const keptPose = keptPrepared.value.pose({ drive: 20 });
      keptPrepared.value.close();
      assert.ok(keptPose.success);
      assert.ok(
        keptPose.value.values.follow !== 0,
        "Surviving child linkage must still drive follower after parent drops its own `x`",
      );

      // B. Edit: child drops `x`, parent keeps `x`: coupling MUST be pruned with zero errors.
      const dropOnChild = makeModel({
        id: "mech",
        parentHasX: true,
        childHasX: false,
        parentBeforeChild,
      });
      assert.ok(compiler.parts.update(dropOnChild).success);
      const prunedPrepared = compiler.parts.prepare("mech", { ports: [], controls: ["drive", "follow"] });
      assert.ok(prunedPrepared.success, JSON.stringify(prunedPrepared.success ? null : prunedPrepared.errors));
      const prunedPose = prunedPrepared.value.pose({ drive: 20 });
      prunedPrepared.value.close();
      assert.ok(prunedPose.success);
      assert.equal(prunedPose.value.values.follow, 0, "Pruned child linkage must leave follower free");

      // C. Undo back to keepOnChild: matches fresh `capacity: 0` compiler identically.
      assert.ok(compiler.parts.update(keepOnChild).success);
      assert.ok(fresh.parts.replace([keepOnChild]).success);
      const undone = compiler.parts.prepare("mech", { ports: [], controls: ["drive", "follow"] });
      const baseline = fresh.parts.prepare("mech", { ports: [], controls: ["drive", "follow"] });
      assert.ok(undone.success && baseline.success);
      try {
        assert.deepEqual(undone.value.pose({ drive: 20 }), baseline.value.pose({ drive: 20 }));
      } finally {
        undone.value.close();
        baseline.value.close();
      }

      // D. Misspelt contact name is NOT pruned and produces one finding.
      const misspelt = makeModel({
        id: "mech",
        parentHasX: true,
        childHasX: true,
        parentBeforeChild,
        anchorContact: "misspelt",
      });
      assert.ok(compiler.parts.update(misspelt).success);
      const bad = compiler.parts.prepare("mech", { ports: [], controls: ["drive", "follow"] });
      bad.value?.close();
      assert.equal(bad.success, false);
      assert.equal(bad.errors.length, 1, JSON.stringify(bad.errors));
      assert.ok(bad.errors[0]!.reason.includes("misspelt"), JSON.stringify(bad.errors));
    }
  });

  test("prunes rolling bands whose port-mark radius is conditionally dropped while preserving undeclared mark errors (#8795)", () => {
    const emptyModels: IPartModelSource = {
      resolve: () => null,
      outline: () => ({ cyclic: false, draws: false }),
    };

    const wheelLeaf = (markWhen?: { readonly axis: string; readonly option: string }): IAutoMoviePartLeaf =>
      leaf(undefined, {
        hub: PORT,
        treadMark: {
          frame: { xyz: [0.3, 0, 0], xyzw: [0, 0, 0, 1] },
          accepts: "both",
          ...(markWhen !== undefined ? { when: markWhen } : {}),
        },
      });

    const wheelUnit = (
      treadOn: boolean,
      includeTypo: boolean,
    ): IAutoMoviePartUse => ({
      draw: {
        family: "band-mark",
        units: {},
        choices: {
          tread: {
            value: treadOn ? "on" : "off",
            options: { on: {}, off: {} },
          },
        },
      },
      part: {
        type: "assembly",
        base: "hub",
        uses: {
          hub: { part: leaf() },
          wheel: { part: wheelLeaf({ axis: "tread", option: "on" }) },
          optionalMark: {
            part: wheelLeaf(),
            when: { axis: "tread", option: "on" },
          },
        },
        joins: {
          spin: {
            type: "hinge",
            from: { use: "hub", name: "a" },
            to: { use: "wheel", name: "hub" },
            range: [-180, 180],
          },
          markJoin: {
            type: "fixed",
            from: { use: "wheel", name: "hub" },
            to: { use: "optionalMark", name: "hub" },
          },
        },
        bands: {
          byPortMark: {
            at: { use: "wheel", name: "hub" },
            axis: { joint: "spin" },
            coaxialGap: 0.01,
            coaxialAngle: 2,
            radius: { use: "wheel", name: "treadMark" },
            interval: [-0.05, 0.05],
            material: "rubber",
          },
          byAbsentUseMark: {
            at: { use: "wheel", name: "hub" },
            axis: { joint: "spin" },
            coaxialGap: 0.01,
            coaxialAngle: 2,
            radius: { use: "optionalMark", name: "treadMark" },
            interval: [-0.05, 0.05],
            material: "rubber",
          },
          numericBand: {
            at: { use: "wheel", name: "hub" },
            axis: { joint: "spin" },
            coaxialGap: 0.01,
            coaxialAngle: 2,
            radius: 0.3,
            interval: [-0.05, 0.05],
            material: "rubber",
          },
          ...(includeTypo
            ? {
                typoMark: {
                  at: { use: "wheel", name: "hub" },
                  axis: { joint: "spin" },
                  coaxialGap: 0.01,
                  coaxialAngle: 2,
                  radius: { use: "wheel", name: "noSuchMark" },
                  interval: [-0.05, 0.05],
                  material: "rubber",
                },
              }
            : {}),
        },
      },
    });

    const parentAssembly = (treadOn: boolean, includeTypo: boolean): IAutoMoviePartUse => ({
      part: {
        type: "assembly",
        base: "unit",
        uses: { unit: wheelUnit(treadOn, includeTypo) },
        joins: {},
        bands: {
          forwardedPortMark: { use: "unit", name: "byPortMark" },
          forwardedAbsentUse: { use: "unit", name: "byAbsentUseMark" },
          forwardedNumeric: { use: "unit", name: "numericBand" },
          ...(includeTypo ? { forwardedTypo: { use: "unit", name: "typoMark" } } : {}),
        },
      },
    });

    // 1. Choice `tread = off`: both child port-mark bands and their parent forwards are pruned;
    //    numeric band and undeclared typo mark stay intact so downstream validation reports the typo.
    const offBound = bindPartTree("band-mark-off", parentAssembly(false, true), emptyModels);
    assert.deepEqual(offBound.errors, []);
    assert.ok(offBound.root.part.type === "assembly");
    assert.deepEqual(
      Object.keys(offBound.root.part.bands ?? {}).sort(),
      ["forwardedNumeric", "forwardedTypo"],
    );
    const offUnit = offBound.root.part.uses.unit!.part;
    assert.ok(offUnit.type === "assembly");
    assert.deepEqual(
      Object.keys(offUnit.bands ?? {}).sort(),
      ["numericBand", "typoMark"],
    );

    // 2. Choice `tread = on`: both port-mark bands and parent forwards survive cleanly.
    const onBound = bindPartTree("band-mark-on", parentAssembly(true, false), emptyModels);
    assert.deepEqual(onBound.errors, []);
    assert.ok(onBound.root.part.type === "assembly");
    assert.deepEqual(
      Object.keys(onBound.root.part.bands ?? {}).sort(),
      ["forwardedAbsentUse", "forwardedNumeric", "forwardedPortMark"],
    );

    // 3. Per-copy conditional mark port pruning: dropping `treadMark` on copy `front` prunes only front's band.
    const keyedAssembly: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "hub",
      uses: {
        hub: { part: leaf() },
        wheels: { part: wheelLeaf(), copies: [{ key: "front" }, { key: "rear" }] },
      },
      joins: {
        frontSpin: {
          type: "hinge",
          from: { use: "hub", name: "a" },
          to: { use: "wheels", key: "front", name: "hub" },
          range: [-180, 180],
        },
        rearSpin: {
          type: "hinge",
          from: { use: "hub", name: "b" },
          to: { use: "wheels", key: "rear", name: "hub" },
          range: [-180, 180],
        },
      },
      bands: {
        frontTread: {
          at: { use: "wheels", key: "front", name: "hub" },
          axis: { joint: "frontSpin" },
          coaxialGap: 0.01,
          coaxialAngle: 2,
          radius: { use: "wheels", key: "front", name: "treadMark" },
          interval: [-0.05, 0.05],
          material: "rubber",
        },
        rearTread: {
          at: { use: "wheels", key: "rear", name: "hub" },
          axis: { joint: "rearSpin" },
          coaxialGap: 0.01,
          coaxialAngle: 2,
          radius: { use: "wheels", key: "rear", name: "treadMark" },
          interval: [-0.05, 0.05],
          material: "rubber",
        },
      },
    };
    const prunedKeyed = dropAbsentUses(keyedAssembly, {
      uses: new Set(),
      joints: new Set(),
      sites: new Set(),
      channels: new Set(),
      lines: new Set(),
      lights: new Set(),
      childCopyPorts: new Map([
        ["wheels", new Map([["front", new Set(["treadMark"])]])],
      ]),
    });
    assert.deepEqual(Object.keys(prunedKeyed.bands ?? {}), ["rearTread"]);
  });
});
