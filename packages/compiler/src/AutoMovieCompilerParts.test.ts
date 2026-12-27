import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import type { IAutoMovieCompilerGenerator } from "./session";
import { box } from "./internal/test/box";

function port(
  x: number,
  y: number,
  z: number,
  accepts: IAutoMoviePartPort["accepts"] = "both",
  fit?: IAutoMoviePartPort.IFit,
): IAutoMoviePartPort {
  return {
    frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
    accepts,
    ...(fit === undefined ? {} : { fit }),
  };
}

function block(
  width: number,
  height: number,
  depth: number,
  ports: Readonly<Record<string, IAutoMoviePartPort>>,
  kgPerM3: number = 500,
): IAutoMoviePart {
  return {
    type: "leaf",
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "density", kgPerM3 },
    },
    ports,
  };
}

function ref(use: string, name: string, key?: string): IAutoMoviePartRef {
  return key === undefined ? { use, name } : { use, name, key };
}

function makeIndicatorPanel(): IAutoMoviePartModel {
  const plate: IAutoMoviePart = block(0.16, 0.02, 0.16, {
    foot: port(0, -0.01, 0),
    seat: port(0, 0.01, 0),
  });
  const pin: IAutoMoviePart = block(0.02, 0.04, 0.02, {
    foot: port(0, -0.02, 0),
    tip: port(0, 0.02, 0),
  });
  const stand: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "plate",
    uses: { plate: { part: plate }, pin: { part: pin } },
    joins: {
      stem: {
        type: "fixed",
        from: ref("plate", "seat"),
        to: ref("pin", "foot"),
      },
    },
    ports: { foot: ref("plate", "foot"), axle: ref("pin", "tip") },
  };
  const face: IAutoMoviePart = block(0.12, 0.01, 0.02, {
    hub: port(0, -0.005, 0),
    mark: port(0.05, 0.005, 0),
  });
  const dial: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "stand",
    uses: { stand: { part: stand }, face: { part: face } },
    joins: {
      turn: {
        type: "hinge",
        from: ref("stand", "axle"),
        to: ref("face", "hub"),
        range: [-120, 120],
      },
    },
    ports: { base: ref("stand", "foot"), mark: ref("face", "mark") },
    controls: { turn: { joint: "turn" } },
  };
  const panel: IAutoMoviePart = block(0.6, 0.02, 0.24, {
    left: port(-0.15, 0.01, 0),
    right: port(0.15, 0.01, 0),
  });
  const pair: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "panel",
    uses: {
      panel: { part: panel },
      left: { part: dial },
      right: { part: dial },
    },
    joins: {
      l: {
        type: "fixed",
        from: ref("panel", "left"),
        to: ref("left", "base"),
      },
      r: {
        type: "fixed",
        from: ref("panel", "right"),
        to: ref("right", "base"),
      },
    },
    controls: { lhs: ref("left", "turn"), rhs: ref("right", "turn") },
    ports: { leftMark: ref("left", "mark"), rightMark: ref("right", "mark") },
  };
  return {
    type: "part-model",
    id: "instrument",
    root: { part: pair },
  };
}

function makeGripHandle(
  id: string,
  boreRadius: number,
  includeGrip: boolean,
): IAutoMoviePartModel {
  const leaf: IAutoMoviePart = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.1, height: 0.04, depth: 0.04 },
      weight: { type: "measured", kg: 0.2 },
    },
    ports: {
      mount: port(0, -0.02, 0, "base", {
        spec: "bore-m10",
        radius: { dimension: "bore" } as unknown as number,
        clearance: [0, 0.002],
      }),
      ...(includeGrip ? { grip: port(0.05, 0, 0, "both") } : {}),
    },
  };
  return {
    type: "part-model",
    id,
    root: {
      part: leaf,
      values: { bore: boreRadius },
    },
  };
}

function makeDualGripAssembly(
  leftRefId: string,
  rightRefId: string,
  rightBoreOverride?: number,
): IAutoMoviePartModel {
  const bar: IAutoMoviePart = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.4, height: 0.04, depth: 0.04 },
      weight: { type: "measured", kg: 1 },
    },
    ports: {
      leftSeat: port(-0.15, 0.02, 0, "support", {
        spec: "bore-m10",
        radius: 0.005,
        clearance: [0, 0.002],
      }),
      rightSeat: port(0.15, 0.02, 0, "support", {
        spec: "bore-m10",
        radius: 0.005,
        clearance: [0, 0.002],
      }),
      // Parent also exposes a port named `grip` so child failure must never fall back to parent `grip`.
      grip: port(0, -0.02, 0, "both"),
    },
  };
  const assembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "bar",
    uses: {
      bar: { part: bar },
      left: {
        part: { type: "reference", target: "part-model", id: leftRefId },
      },
      right: {
        part: { type: "reference", target: "part-model", id: rightRefId },
        ...(rightBoreOverride === undefined
          ? {}
          : { values: { bore: rightBoreOverride } }),
      },
    },
    joins: {
      l: {
        type: "fixed",
        from: ref("bar", "leftSeat"),
        to: ref("left", "mount"),
      },
      r: {
        type: "fixed",
        from: ref("bar", "rightSeat"),
        to: ref("right", "mount"),
      },
    },
    ports: {
      parentGrip: ref("bar", "grip"),
      leftGrip: ref("left", "grip"),
      rightGrip: ref("right", "grip"),
    },
  };
  return {
    type: "part-model",
    id: "yoke",
    root: { part: assembly },
  };
}

describe("compiler.parts AC21 binding, scoping, publication and session isolation", (): void => {
  test("isolates a failed occurrence binding and recovers on edit", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    const fresh: AutoMovieCompiler = new AutoMovieCompiler({ capacity: 0 });
    try {
      const handleOk: IAutoMoviePartModel = makeGripHandle("handle-ok", 0.006, true);
      const handleBroken: IAutoMoviePartModel = makeGripHandle("handle-broken", 0.006, false);
      const yokeBroken: IAutoMoviePartModel = makeDualGripAssembly(
        "handle-ok",
        "handle-broken",
        0.02, // exceeds [0, 0.002] bore clearance on right occurrence only
      );

      const r1 = compiler.parts.replace([handleOk, handleBroken, yokeBroken]);
      assert.ok(r1.success);
      assert.equal(r1.value, 1);

      // Preparing yoke fails because right occurrence has out-of-band bore fit and missing `grip` port;
      // parent's own `grip` port must NOT satisfy `ref("right", "grip")`, and left occurrence remains sound.
      const failed = compiler.parts.prepare("yoke", {
        ports: ["parentGrip", "leftGrip", "rightGrip"],
        controls: [],
      });
      assert.ok(!failed.success);
      assert.equal(failed.value, null);
      assert.ok(failed.errors.length >= 2);
      // Verify errors report the right occurrence / rightGrip port without blaming `left`.
      const errorText: string = failed.errors.map((e) => e.reason).join("\n");
      assert.ok(errorText.includes("grip") || errorText.includes("rightGrip"));
      assert.ok(!errorText.includes("leftGrip"));

      // Repair right handle (restore `grip` port) and restore valid bore on right occurrence;
      // verify exact parity with a fresh `capacity: 0` compiler.
      const handleRepaired: IAutoMoviePartModel = makeGripHandle("handle-broken", 0.006, true);
      const yokeRepaired: IAutoMoviePartModel = makeDualGripAssembly(
        "handle-ok",
        "handle-broken",
        0.006,
      );
      const r2 = compiler.parts.update(handleRepaired);
      assert.ok(r2.success);
      assert.equal(r2.value, 2);
      const r3 = compiler.parts.update(yokeRepaired);
      assert.ok(r3.success);
      assert.equal(r3.value, 3);

      assert.ok(fresh.parts.replace([handleOk, handleRepaired, yokeRepaired]).success);
      const req = { ports: ["parentGrip", "leftGrip", "rightGrip"], controls: [] };
      const recovered = compiler.parts.prepare("yoke", req);
      const freshPrepared = fresh.parts.prepare("yoke", req);
      assert.ok(recovered.success && freshPrepared.success);
      assert.equal(recovered.value.revision, 3);
      try {
        const poseA = recovered.value.pose({});
        const poseB = freshPrepared.value.pose({});
        assert.ok(poseA.success && poseB.success);
        assert.deepEqual(poseA.value, poseB.value);
        assert.ok(nclose(poseA.value.ports.leftGrip!.xyz[0], -0.1, 1e-9));
        assert.ok(nclose(poseA.value.ports.rightGrip!.xyz[0], 0.2, 1e-9));
        assert.ok(nclose(poseA.value.ports.parentGrip!.xyz[0], 0, 1e-9));
      } finally {
        recovered.value.close();
        freshPrepared.value.close();
      }
    } finally {
      compiler.close();
      fresh.close();
    }
  });

  test("indicator panel evaluates analytic 90-degree pose, mass and reader isolation across edit, eviction and close", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({ capacity: 0 });
    try {
      const instrument: IAutoMoviePartModel = makeIndicatorPanel();
      const rev1 = compiler.parts.replace([instrument]);
      assert.ok(rev1.success);
      assert.equal(rev1.value, 1);

      // Identical replace preserves revision.
      const revSame = compiler.parts.replace([makeIndicatorPanel()]);
      assert.ok(revSame.success);
      assert.equal(revSame.value, 1);

      // Verify total mass through unified compiler.model product path: 1.44 + 2*(0.256+0.008+0.012) = 1.992 kg.
      const massProps = compiler.model.product(
        { type: "reference", target: "part-model", id: "instrument" },
        { type: "properties" },
      );
      assert.ok(massProps.success && massProps.value !== null);
      assert.ok(nclose(massProps.value.mass, 1.992, 1e-9));

      const request = {
        ports: ["leftMark", "rightMark"],
        controls: ["lhs", "rhs"],
      };
      const prepared = compiler.parts.prepare("instrument", request);
      assert.ok(prepared.success);
      const reader = prepared.value;
      assert.equal(reader.revision, 1);

      // At rest: leftMark at (-0.10, 0.08, 0), rightMark at (0.20, 0.08, 0).
      const rest = reader.pose({});
      assert.ok(rest.success);
      assert.ok(nclose(rest.value.ports.leftMark!.xyz[0], -0.1, 1e-9));
      assert.ok(nclose(rest.value.ports.leftMark!.xyz[1], 0.08, 1e-9));
      assert.ok(nclose(rest.value.ports.leftMark!.xyz[2], 0, 1e-9));
      assert.ok(nclose(rest.value.ports.rightMark!.xyz[0], 0.2, 1e-9));

      // Quarter turn of lhs (+90 deg about +Y): leftMark -> (-0.15, 0.08, -0.05), rightMark unchanged.
      const turned = reader.pose({ lhs: 90 });
      assert.ok(turned.success);
      assert.ok(nclose(turned.value.ports.leftMark!.xyz[0], -0.15, 1e-9));
      assert.ok(nclose(turned.value.ports.leftMark!.xyz[1], 0.08, 1e-9));
      assert.ok(nclose(turned.value.ports.leftMark!.xyz[2], -0.05, 1e-9));
      assert.ok(nclose(turned.value.ports.rightMark!.xyz[0], 0.2, 1e-9));
      assert.ok(nclose(turned.value.ports.rightMark!.xyz[1], 0.08, 1e-9));
      assert.ok(nclose(turned.value.ports.rightMark!.xyz[2], 0, 1e-9));

      // Reject unknown control write while keeping partial pose.
      const unknown = reader.pose({ nonexistent: 15 });
      assert.ok(!unknown.success);
      assert.equal(unknown.errors[0]?.kind, "reference");

      // Unrequested control write is rejected.
      const onlyLhs = compiler.parts.prepare("instrument", {
        ports: ["leftMark"],
        controls: ["lhs"],
      });
      assert.ok(onlyLhs.success);
      try {
        const unreq = onlyLhs.value.pose({ rhs: 45 });
        assert.ok(!unreq.success);
        assert.equal(unreq.errors[0]?.kind, "reference");
      } finally {
        onlyLhs.value.close();
      }

      // Edit model, evict (capacity: 0) and close session: retained reader still answers identically.
      assert.ok(compiler.parts.replace([]).success);
      compiler.close();
      const retained = reader.pose({ lhs: 90 });
      assert.ok(retained.success);
      assert.deepEqual(retained.value, turned.value);

      // Closing the reader returns stale on subsequent pose calls.
      reader.close();
      const afterClose = reader.pose({ lhs: 90 });
      assert.ok(!afterClose.success);
      assert.equal(afterClose.value, null);
      assert.equal(afterClose.errors[0]?.kind, "stale");
    } finally {
      compiler.close();
    }
  });

  test("replace isolates part-model subset, diagnoses duplicates with both locations and preserves unrelated families", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      // Seed an unrelated legacy model.
      assert.ok(compiler.add(box(4)).success);

      const locA: IAutoMovieCompilerLocation = { file: "parts.ts", line: 10, column: 1 };
      const locB: IAutoMovieCompilerLocation = { file: "parts.ts", line: 22, column: 1 };
      const first: IAutoMoviePartModel = {
        type: "part-model",
        id: "dup",
        location: locA,
        root: { part: block(1, 1, 1, { p: port(0, 0, 0) }) },
      };
      const second: IAutoMoviePartModel = {
        type: "part-model",
        id: "dup",
        location: locB,
        root: { part: block(5, 1, 1, { p: port(0, 0, 0) }) },
      };

      const dupResult = compiler.parts.replace([first, second]);
      assert.ok(!dupResult.success);
      assert.equal(typeof dupResult.value, "number");
      assert.equal(dupResult.errors[0]?.kind, "duplicate");
      assert.deepEqual(dupResult.errors[0]?.sources, [locA, locB]);

      // First admissible definition stands (width 1 -> mass 1*1*1*500 = 500 kg).
      const props = compiler.model.product(
        { type: "reference", target: "part-model", id: "dup" },
        { type: "properties" },
      );
      assert.ok(props.success && props.value !== null);
      assert.ok(nclose(props.value.mass, 500, 1e-9));

      // Unrelated legacy model survived `parts.replace`.
      const legacy = compiler.model.product("box", { type: "restExtent" });
      assert.ok(legacy.success && legacy.value !== null);
      assert.ok(nclose(legacy.value.max.x - legacy.value.min.x, 4, 1e-9));

      // Unknown update target is refused without altering accepted definitions.
      const missingUpdate = compiler.parts.update({
        type: "part-model",
        id: "unknown-id",
        root: { part: block(2, 2, 2, { p: port(0, 0, 0) }) },
      });
      assert.ok(!missingUpdate.success);
      assert.equal(missingUpdate.errors[0]?.kind, "reference");
      assert.equal(missingUpdate.value, dupResult.value);

      // Invalid root (contains a symbol) retains its previously accepted definition.
      const invalidUpdate = compiler.parts.update({
        ...first,
        root: {
          part: block(9, 1, 1, { p: port(0, 0, 0) }),
          extra: Symbol("bad"),
        } as unknown as IAutoMoviePartUse,
      });
      assert.ok(!invalidUpdate.success);
      const stillFirst = compiler.model.product(
        { type: "reference", target: "part-model", id: "dup" },
        { type: "properties" },
      );
      assert.ok(stillFirst.success && stillFirst.value !== null);
      assert.ok(nclose(stillFirst.value.mass, 500, 1e-9));
    } finally {
      compiler.close();
    }
  });

  test("reordering repeated copies preserves sampled sizes, distinguishes cycles from sibling reuse and recovers missing refs", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const makeSeededCopies = (keys: readonly string[]): IAutoMoviePartModel => ({
        type: "part-model",
        id: "array",
        root: {
          seed: 42,
          part: {
            type: "assembly",
            base: "rail",
            uses: {
              rail: { part: block(2, 0.1, 0.1, { anchor: port(0, 0, 0) }) },
              posts: {
                draw: {
                  family: "post",
                  units: { h: "m" },
                  bands: {
                    h: {
                      minimum: 0.2,
                      maximum: 1.0,
                      unit: "m",
                      source: { type: "estimate", reason: "test fixture" },
                    },
                  },
                },
                part: {
                  type: "leaf",
                  element: {
                    shape: {
                      type: "box",
                      width: 0.05,
                      height: { dimension: "h" },
                      depth: 0.05,
                    },
                    weight: { type: "density", kgPerM3: 500 },
                  },
                  ports: {
                    top: {
                      frame: { xyz: [0, { dimension: "h" }, 0], xyzw: [0, 0, 0, 1] },
                      accepts: "both",
                    },
                  },
                },
                copies: keys.map((key, index) => ({
                  key,
                  frame: { xyz: [key === "alpha" ? -0.5 : 0.5, 0, 0], xyzw: [0, 0, 0, 1] },
                  // Distinct order index must not alter key-based stream seed.
                  ...(index >= 0 ? {} : {}),
                })),
              },
            },
            joins: {},
            ports: {
              alphaTop: ref("posts", "top", "alpha"),
              betaTop: ref("posts", "top", "beta"),
            },
          },
        },
      });

      assert.ok(compiler.parts.replace([makeSeededCopies(["alpha", "beta"])]).success);
      const rAB = compiler.parts.prepare("array", { ports: ["alphaTop", "betaTop"], controls: [] });
      assert.ok(rAB.success);
      const poseAB = rAB.value.pose({});
      rAB.value.close();
      assert.ok(poseAB.success);

      assert.ok(compiler.parts.replace([makeSeededCopies(["beta", "alpha"])]).success);
      const rBA = compiler.parts.prepare("array", { ports: ["alphaTop", "betaTop"], controls: [] });
      assert.ok(rBA.success);
      const poseBA = rBA.value.pose({});
      rBA.value.close();
      assert.ok(poseBA.success);

      const alphaY: number = poseAB.value.ports.alphaTop!.xyz[1];
      const betaY: number = poseAB.value.ports.betaTop!.xyz[1];
      assert.ok(alphaY >= 0.2 && alphaY <= 1.0);
      assert.ok(betaY >= 0.2 && betaY <= 1.0);
      assert.equal(alphaY, poseBA.value.ports.alphaTop!.xyz[1]);
      assert.equal(betaY, poseBA.value.ports.betaTop!.xyz[1]);
      assert.notEqual(alphaY, betaY);

      // Unseeded draw without midpoint policy emits missing-seed warning; midpoint policy stays silent.
      const unseededModel = (unseeded?: "midpoint"): IAutoMoviePartModel => ({
        type: "part-model",
        id: "unseeded",
        root: {
          draw: {
            family: "knob",
            units: { d: "m" },
            ...(unseeded === undefined ? {} : { unseeded }),
            bands: {
              d: {
                minimum: 0.2,
                maximum: 0.6,
                unit: "m",
                source: { type: "estimate", reason: "test fixture" },
              },
            },
          },
          part: {
            type: "leaf",
            element: {
              shape: { type: "box", width: { dimension: "d" }, height: 0.1, depth: 0.1 },
              weight: { type: "measured", kg: 0.5 },
            },
            ports: { top: { frame: { xyz: [{ dimension: "d" }, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
          },
        },
      });
      assert.ok(compiler.parts.replace([unseededModel()]).success);
      const warnPrep = compiler.parts.prepare("unseeded", { ports: ["top"], controls: [] });
      assert.ok(warnPrep.success);
      assert.ok((warnPrep.warnings?.length ?? 0) >= 1);
      assert.equal(warnPrep.warnings![0]!.kind, "missing");
      const warnPose = warnPrep.value.pose({});
      warnPrep.value.close();
      assert.ok(warnPose.success && nclose(warnPose.value.ports.top!.xyz[0], 0.4, 1e-9));

      assert.ok(compiler.parts.replace([unseededModel("midpoint")]).success);
      const quietPrep = compiler.parts.prepare("unseeded", { ports: ["top"], controls: [] });
      assert.ok(quietPrep.success);
      assert.equal(quietPrep.warnings?.length ?? 0, 0);
      quietPrep.value.close();

      // Cycle detection vs missing-reference recovery.
      const cycA: IAutoMoviePartModel = {
        type: "part-model",
        id: "cyc-a",
        root: { part: { type: "reference", target: "part-model", id: "cyc-b" } },
      };
      const cycB: IAutoMoviePartModel = {
        type: "part-model",
        id: "cyc-b",
        root: { part: { type: "reference", target: "part-model", id: "cyc-a" } },
      };
      const parentMissing: IAutoMoviePartModel = {
        type: "part-model",
        id: "parent-miss",
        root: { part: { type: "reference", target: "part-model", id: "child-miss" } },
      };
      assert.ok(compiler.parts.replace([cycA, cycB, parentMissing]).success);

      const cycleRead = compiler.parts.prepare("cyc-a", { ports: [], controls: [] });
      assert.ok(!cycleRead.success);
      assert.ok(cycleRead.errors.some((e) => e.kind === "cycle"));

      const missRead = compiler.parts.prepare("parent-miss", { ports: [], controls: [] });
      assert.ok(!missRead.success);
      assert.ok(missRead.errors.some((e) => e.kind === "reference"));

      // Re-inserting missing child recovers `parent-miss` without removing it.
      const childMiss: IAutoMoviePartModel = {
        type: "part-model",
        id: "child-miss",
        root: { part: block(0.5, 0.5, 0.5, { p: port(0, 0, 0) }) },
      };
      assert.ok(compiler.parts.replace([cycA, cycB, parentMissing, childMiss]).success);
      const recovered = compiler.parts.prepare("parent-miss", { ports: ["p"], controls: [] });
      assert.ok(recovered.success);
      recovered.value.close();
    } finally {
      compiler.close();
    }
  });

  test("wires part-model into staging rig reading with bands and rejects non-rig generators without figure fallback", (): void => {
    const noRigGenerator: IAutoMovieCompilerGenerator = {
      products: { orchard: ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
      install: () => () => ({
        product: (() => ({ success: true, value: null })) as never,
      }),
    };
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      generators: [noRigGenerator],
    });
    try {
      const instrument: IAutoMoviePartModel = makeIndicatorPanel();
      assert.ok(compiler.parts.replace([instrument]).success);
      assert.ok(compiler.add({ type: "orchard", id: "plums" } as never).success);

      // Staging referencing a `"part-model"` compiles cleanly through `createPartModelRigReader`.
      const partStaging: IAutoMovieStaging = {
        type: "staging",
        id: "part-stage",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        bodies: [
          {
            id: "panel",
            rig: { type: "reference", target: "part-model", id: "instrument" },
            fixed: true,
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          },
        ],
        statements: [
          { type: "instant", id: "done", at: { type: "second", second: 1 } },
        ],
        end: { type: "instant", id: "done" },
      };
      const compiledPart = compiler.staging.compile({ staging: partStaging });
      assert.ok(compiledPart.success);

      // Staging referencing a custom generator without a `"rig"` product returns `unsupported` (never read as a figure!).
      const badStaging: IAutoMovieStaging = {
        ...partStaging,
        id: "orchard-stage",
        bodies: [
          {
            ...partStaging.bodies[0]!,
            id: "tree",
            rig: { type: "reference", target: "orchard", id: "plums" } as never,
          },
        ],
      };
      const compiledBad = compiler.staging.compile({ staging: badStaging });
      assert.ok(!compiledBad.success);
      assert.ok(compiledBad.errors.some((e) => e.kind === "unsupported"));

      // Appearance query returns display model through `realizePartAppearance`.
      const app = compiler.parts.appearance("instrument");
      assert.ok(app.success);
      assert.equal(app.value.id, "instrument");
      assert.ok(app.value.parts.length > 0);
    } finally {
      compiler.close();
    }
  });
});
