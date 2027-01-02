import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAttachment,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import type { IAutoMovieCompilerGenerator } from "./session";
import { box } from "./internal/test/box";
import { saloonModel } from "./internal/test/saloonRooms";

/** Sine and cosine of 1 rad, half of a turn by 2 rad. */
const SIN_1: number = 0.8414709848078965;
const COS_1: number = 0.5403023058681398;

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

test("refuses keyed copies in a singular model root before resolving its target", () => {
  const executed: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe(event) { if (event.type === "execute") executed.push(event.name); },
  });
  const model: IAutoMoviePartModel = { type: "part-model", id: "crate", root: { part: block(1, 1, 1, {}) } };
  const query = { target: "part-model", id: "row" } as const;
  for (const copies of [[], [{ key: "A" }, { key: "B" }]]) {
    const row: IAutoMoviePartModel = {
      type: "part-model", id: query.id,
      root: { part: { type: "reference", target: "part-model", id: model.id }, copies },
    };
    assert.ok(compiler.parts.replace([model, row]).success);
    executed.length = 0;
    const result = compiler.model.product(query, { type: "scene" });
    assert.ok(!result.success && result.value === null);
    assert.deepEqual(result.errors.map((e) => [e.kind, e.segments]), [["unsupported", ["root", "copies"]]]);
    assert.equal(executed.filter((name) => name === "partModel.bind").length, 1);
    assert.equal(executed.filter((name) => name === "partModel.forms").length, 0);
  }
});

test("refreshes a gate after only its control export changes", () => {
  using compiler = new AutoMovieCompiler();
  const source = saloonModel();
  const part = source.root.part;
  assert.ok(part.type === "assembly");
  const frame = (z: number) => ({ position: { x: 0, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  const read = (session: AutoMovieCompiler, joint: string | null) => {
    const model: IAutoMoviePartModel = {
      ...source, root: { part: { ...part, controls: joint ? { swing: { joint } } : {} } },
    };
    assert.ok(session.parts.replace([model]).success);
    const layout = session.environment.compile({
      type: "environment", id: "hall", entries: [{
        type: "place", id: "gate", content: {
          type: "object", model: { part: { type: "reference", target: "part-model", id: model.id } },
          anchors: { start: frame(-1), end: frame(1) },
          ways: [{
            id: "cross", from: ["gate", "start"], to: ["gate", "end"],
            width: 0.9, points: [frame(-1).position, frame(1).position], joints: ["swing"],
          }],
        },
      }],
    });
    assert.equal(layout.success, joint !== null, JSON.stringify(layout.success ? [] : layout.errors));
    if (!layout.success) {
      assert.ok(layout.errors.some((e) => e.segments.at(-2) === "joints" && e.segments.at(-1) === 0));
      return null;
    }
    const fixture = session.environment.fixture({ environment: layout.value, path: ["gate", "cross"] });
    assert.deepEqual(fixture.value?.jointIds, [joint]);
    return { environment: layout.value, solids: session.environment.collisionWorld(layout.value).value?.anchored };
  };
  const left = read(compiler, "leftSwing");
  assert.ok(left);
  for (const joint of ["rightSwing", null, "leftSwing"]) {
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    const current = read(compiler, joint);
    assert.deepEqual(current?.solids, read(fresh, joint)?.solids);
    if (current) assert.deepEqual(current.solids, left.solids);
    assert.deepEqual(compiler.environment.fixture({
      environment: left.environment, path: ["gate", "cross"],
    }).value?.jointIds, ["leftSwing"]);
  }
});

test("binds keyed copies on a direct environment object", () => {
  const executed: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe(event) { if (event.type === "execute") executed.push(event.name); },
  });
  const model: IAutoMoviePartModel = { type: "part-model", id: "crate", root: { part: block(1, 1, 1, {}) } };
  assert.ok(compiler.parts.replace([model]).success);
  const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
  const check = (x: number | null) => {
    const use: IAutoMoviePartUse = {
      part: { type: "reference", target: "part-model", id: model.id },
      copies: x === null ? [] : [{ key: "A", frame: frame(-2) }, { key: "B", frame: frame(x) }],
    };
    const space = compiler.environment.compile({
      type: "environment", id: "space", entries: [],
      space: { type: "space", id: "room", places: [{ name: "row", frame: frame(0), use }] },
    });
    assert.ok(space.success, JSON.stringify(space.success ? [] : space.errors));
    executed.length = 0;
    const result = compiler.environment.compile({
      type: "environment", id: "direct",
      entries: [{ type: "place", id: "row", content: { type: "object", model: use } }],
    });
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    const rows = result.value.placements.map((p) => [p.path, p.frame.position.x]);
    assert.deepEqual(rows, x === null ? [] : [[["row", "A"], -2], [["row", "B"], x]]);
    assert.deepEqual(rows, space.value.placements.map((p) => [p.path, p.frame.position.x]));
    const display = compiler.environment.display(result.value);
    assert.deepEqual(display.value?.map((d) => d.placement), result.value.placements.map((p) => p.id));
    const world = compiler.environment.collisionWorld(result.value);
    assert.equal(world.value?.anchored.length, rows.length);
    if (x === null) assert.equal(executed.filter((name) => name.startsWith("partModel.")).length, 0);
    return rows;
  };
  check(null);
  const initial = check(2);
  check(4);
  assert.deepEqual(check(2), initial);
});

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
      // parent's own `grip` port must NOT satisfy `ref("right", "grip")`, and left occurrence remains sound
      // so the partial reader stays inspectable for surviving ports beside the located errors.
      const failed = compiler.parts.prepare("yoke", {
        ports: ["parentGrip", "leftGrip", "rightGrip"],
        controls: [],
      });
      assert.ok(!failed.success);
      assert.ok(failed.value !== null);
      try {
        const partial = failed.value.pose({});
        assert.ok(partial.value !== null);
        assert.ok(Object.hasOwn(partial.value.ports, "parentGrip"));
        assert.ok(Object.hasOwn(partial.value.ports, "leftGrip"));
      } finally {
        failed.value.close();
      }
      assert.ok(failed.errors.length >= 2);
      // Verify errors report the right occurrence / rightGrip port without blaming `left`.
      const errorText: string = failed.errors.map((e) => e.reason).join("\n");
      assert.ok(errorText.includes("grip") || errorText.includes("rightGrip"));
      assert.ok(!errorText.includes("leftGrip"));
      // Positive control: a genuinely missing model returns null (no fabricated reader).
      const absent = compiler.parts.prepare("missing-yoke", {
        ports: ["parentGrip"],
        controls: [],
      });
      assert.equal(absent.success, false);
      assert.equal(absent.value, null);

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
      const turnedSnapshot = structuredClone(turned.value);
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
      assert.deepEqual(retained.value, turnedSnapshot);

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

      // Invalid root (contains a symbol) retains its previously accepted definition alongside the admission finding.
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
      assert.equal(stillFirst.success, false);
      assert.ok(stillFirst.value !== null);
      assert.ok(nclose(stillFirst.value.mass, 500, 1e-9));
      assert.ok(stillFirst.errors.some(({ kind }) => kind === "unsupported"));
      // Clean repair restores clean success with the accepted mass.
      assert.ok(compiler.parts.update(first).success);
      const repaired = compiler.model.product(
        { type: "reference", target: "part-model", id: "dup" },
        { type: "properties" },
      );
      assert.ok(repaired.success && repaired.value !== null);
      assert.ok(nclose(repaired.value.mass, 500, 1e-9));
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
              color: "#808080",
              roughness: 0.5,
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
      assert.deepEqual(quietPrep.warnings ?? [], []);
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

      // Unified compiler.model.product supports restExtent on part-model via AutoMovieGeometryModel.restExtent.
      const extent = compiler.model.product(
        { type: "reference", target: "part-model", id: "instrument" },
        { type: "restExtent" },
      );
      assert.ok(extent.success && extent.value !== null);
      assert.ok(nclose(extent.value.max.x - extent.value.min.x, 0.6, 1e-6));
    } finally {
      compiler.close();
    }
  });
});

function turnControlGroup(input: {
  readonly id: string;
  readonly body: string;
  readonly control: string;
  readonly from: number;
  readonly to: number;
  readonly start: number | { readonly type: "instant"; readonly id: string };
  readonly duration: number;
}): IAutoMovieStagingGroup {
  return {
    type: "group",
    id: input.id,
    statements: [
      {
        type: "instant",
        id: "begin",
        ...(typeof input.start === "number"
          ? { at: { type: "second", second: input.start } }
          : { bounds: [{ after: input.start, least: 0, most: 0 }] }),
      },
      {
        type: "instant",
        id: "end",
        bounds: [
          {
            after: { type: "instant", id: "begin" },
            least: input.duration,
            most: input.duration,
          },
        ],
      },
      {
        type: "keys",
        id: "turn",
        body: input.body,
        pace: { type: "keyed" },
        keys: [
          {
            at: { type: "instant", id: "begin" },
            values: [{ of: input.control, value: input.from }],
          },
          {
            at: { type: "instant", id: "end" },
            values: [{ of: input.control, value: input.to }],
          },
        ],
      },
    ],
  };
}

describe("compiler.parts AC24 staged playback, exposed controls and timed attachments", (): void => {
  test.each([2, 4])("ordinary staging resolves exposed controls for %i bodies in a single play", (count) => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.parts.replace([makeIndicatorPanel()]).success);
    const declaration = (control: string): IAutoMovieStaging => ({
      type: "staging",
      id: "panels",
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      clearance: null,
      bodies: Array.from({ length: count }, (_, i) => ({
        id: `panel${i}`,
        rig: { type: "reference", target: "part-model", id: "instrument" },
        fixed: true,
        start: {
          in: { type: "world" },
          place: { position: { x: i, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      })),
      statements: [
        { type: "instant", id: "done", at: { type: "second", second: 1 } },
        ...Array.from({ length: count }, (_, i) => turnControlGroup({
          id: `turn${i}`, body: `panel${i}`, control, from: 0, to: 90, start: 0, duration: 1,
        })),
      ],
      end: { type: "instant", id: "done" },
    });
    const staging = declaration("lhs");
    const moved = compiler.staging.motion({ staging });
    assert.ok(moved.success, JSON.stringify(moved.success ? [] : moved.errors));
    const full = compiler.staging.compile({ staging });
    assert.ok(full.success, JSON.stringify(full.success ? [] : full.errors));
    assert.deepEqual(full.value.motion, moved.value);
    assert.equal(runs.filter((name) => name === "stagingCompilation.played").length, 1);
    assert.equal(runs.filter((name) => name === "partModel.compile").length, 1);
    const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: moved.value });
    assert.ok(reader.success);
    const sample = reader.value.read({ second: 1, side: "left", rates: false });
    assert.equal(sample.bodies.length, count);
    for (const body of sample.bodies) {
      assert.ok(body.type === "present");
      assert.deepEqual([...body.values], [90, 0]);
    }
    const invalid = compiler.staging.motion({ staging: declaration("missing") });
    assert.ok(!invalid.success);
    assert.equal(invalid.errors.filter((one) =>
      one.domain === "compiler" && one.kind === "reference" &&
        one.segments[one.segments.length - 1] === "of" && one.value === "missing",
    ).length, count * 2);

    // Mixed valid + invalid controls preserve valid neighbor motion while omitting only invalid commands.
    const mixed: IAutoMovieStaging = {
      ...declaration("lhs"),
      id: "mixed-panels",
      statements: [
        { type: "instant", id: "done", at: { type: "second", second: 1 } },
        turnControlGroup({ id: "turn0", body: "panel0", control: "lhs", from: 0, to: 90, start: 0, duration: 1 }),
        turnControlGroup({ id: "turn1", body: "panel1", control: "missing", from: 0, to: 90, start: 0, duration: 1 }),
      ],
    };
    const mixedMotion = compiler.staging.motion({ staging: mixed });
    assert.equal(mixedMotion.success, false);
    assert.ok(mixedMotion.value !== null, "mixed valid/invalid controls must retain surviving motion");
    assert.ok(
      mixedMotion.errors.some((e) => e.kind === "reference" && e.value === "missing"),
      JSON.stringify(mixedMotion.errors),
    );
    const mixedReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: mixedMotion.value });
    assert.ok(mixedReader.success);
    const mixedEnd = mixedReader.value.read({ second: 1, side: "left", rates: false });
    assert.ok(mixedEnd.bodies[0]?.type === "present");
    assert.deepEqual([...mixedEnd.bodies[0].values], [90, 0]);
    assert.ok(mixedEnd.bodies[1]?.type === "present");
    assert.deepEqual([...mixedEnd.bodies[1].values], [0, 0]);
  });

  test("stages exposed control turn with analytic 90-degree sample, zero-solve shuffled replay and handle retention", (): void => {
    const executes: string[] = [];
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      capacity: 0,
      observe(event) {
        if (event.type === "execute") executes.push(event.name);
      },
    });
    try {
      assert.ok(compiler.parts.replace([makeIndicatorPanel()]).success);
      const request = {
        ports: ["leftMark", "rightMark"],
        controls: ["lhs", "rhs"],
      };
      const turn: IAutoMovieStagingGroup = turnControlGroup({
        id: "read",
        body: "panel",
        control: "lhs",
        from: 0,
        to: 90,
        start: 0,
        duration: 1,
      });
      const staged = compiler.parts.stage({
        bodies: { panel: "instrument" },
        statements: [turn],
        body: "panel",
        seconds: 1,
        request,
      });
      assert.ok(staged.success, JSON.stringify(staged.success ? null : staged.errors));
      const play = staged.value;
      assert.equal(play.revision, 1);

      // Work-count guard: repeated, late-first and out-of-order samples perform ZERO compiler executions.
      executes.length = 0;
      const atEnd = play.sample(1);
      const atStart = play.sample(0);
      const atMid = play.sample(0.5);
      const atEndAgain = play.sample(1);
      assert.deepEqual(executes, []);

      assert.ok(atStart.success && atMid.success && atEnd.success && atEndAgain.success);
      assert.deepEqual(atEnd.value, atEndAgain.value);
      assert.ok(nclose(atStart.value.values.lhs!, 0, 1e-6));
      assert.ok(nclose(atStart.value.values.rhs!, 0, 1e-6));
      assert.ok(nclose(atEnd.value.values.lhs!, 90, 1e-6));
      assert.ok(nclose(atEnd.value.values.rhs!, 0, 1e-6));
      assert.ok(nclose(atEnd.value.ports.leftMark!.xyz[0], -0.15, 1e-6));
      assert.ok(nclose(atEnd.value.ports.leftMark!.xyz[1], 0.08, 1e-6));
      assert.ok(nclose(atEnd.value.ports.leftMark!.xyz[2], -0.05, 1e-6));
      assert.ok(nclose(atEnd.value.ports.rightMark!.xyz[0], 0.2, 1e-6));
      assert.ok(nclose(atEnd.value.ports.rightMark!.xyz[1], 0.08, 1e-6));
      assert.ok(nclose(atEnd.value.ports.rightMark!.xyz[2], 0, 1e-6));

      // Out-of-range sample is rejected cleanly.
      const outLow = play.sample(-0.1);
      const outHigh = play.sample(1.5);
      assert.ok(!outLow.success && outLow.errors[0]?.kind === "range");
      assert.ok(!outHigh.success && outHigh.errors[0]?.kind === "range");

      // World pose for fixed root stays at identity with zero velocity and no support.
      const worldMid = play.world("panel", 0.5);
      assert.ok(worldMid.success);
      assert.deepEqual(worldMid.value.frame.xyz, [0, 0, 0]);
      assert.deepEqual(worldMid.value.metresPerSecond, [0, 0, 0]);
      assert.deepEqual(worldMid.value.radiansPerSecond, [0, 0, 0]);
      assert.equal(worldMid.value.support, undefined);

      // Unknown public control fails stage() cleanly without returning a live handle.
      const badControl = compiler.parts.stage({
        bodies: { panel: "instrument" },
        statements: [
          turnControlGroup({
            id: "bad",
            body: "panel",
            control: "unknownAxis",
            from: 0,
            to: 45,
            start: 0,
            duration: 1,
          }),
        ],
        body: "panel",
        seconds: 1,
        request,
      });
      assert.ok(!badControl.success && badControl.value === null);
      assert.equal(badControl.errors[0]?.kind, "reference");

      // Handle survives edit, capacity: 0 eviction and compiler.close(), then reports stale after close().
      assert.ok(compiler.parts.replace([]).success);
      compiler.close();
      const retained = play.sample(1);
      assert.ok(retained.success);
      assert.deepEqual(retained.value, atEnd.value);
      play.close();
      const afterClose = play.sample(1);
      assert.ok(!afterClose.success && afterClose.value === null);
      assert.equal(afterClose.errors[0]?.kind, "stale");
    } finally {
      compiler.close();
    }
  });

  test("a control that rests elsewhere than at zero keeps its declared numbers, with its follower and a channel", (): void => {
    const lamp: IAutoMoviePartModel = {
      type: "part-model",
      id: "lamp",
      root: {
        part: {
          type: "assembly",
          base: "foot",
          uses: {
            foot: {
              part: block(0.4, 0.1, 0.2, {
                near: port(-0.1, 0.05, 0),
                far: port(0.1, 0.05, 0),
              }),
            },
            arm: { part: block(0.1, 0.02, 0.02, { hub: port(0, 0, 0), tip: port(0.05, 0, 0) }) },
            echo: { part: block(0.1, 0.02, 0.02, { hub: port(0, 0, 0), tip: port(0.05, 0, 0) }) },
          },
          joins: {
            lift: {
              type: "hinge",
              from: ref("foot", "near"),
              to: ref("arm", "hub"),
              range: [10, 80],
              home: 30,
            },
            follow: {
              type: "hinge",
              from: ref("foot", "far"),
              to: ref("echo", "hub"),
              range: [5, 40],
              home: 15,
              drive: "follower",
            },
          },
          ports: { armTip: ref("arm", "tip"), echoTip: ref("echo", "tip") },
          controls: {
            raise: { joint: "lift" },
            echo: { joint: "follow" },
            glow: { channel: "glow" },
          },
          rig: {
            channels: [{ id: "glow", unit: "share", range: { least: 0, most: 1 }, rest: 0.2 }],
            couplings: [
              {
                type: "table",
                id: "half",
                leader: { of: "lift" },
                follower: { of: "follow" },
                rows: [{ leader: 0, follower: 0 }, { leader: 80, follower: 40 }],
              },
            ],
          },
        },
      },
    };
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([lamp]).success);
      const request = { ports: ["armTip", "echoTip"], controls: ["raise", "echo", "glow"] };
      const turn = (control: string, from: number, to: number): IAutoMovieStagingGroup =>
        turnControlGroup({ id: control, body: "lamp", control, from, to, start: 0, duration: 1 });
      const stage = (statements: readonly IAutoMovieStagingGroup[]) =>
        compiler.parts.stage({ bodies: { lamp: "lamp" }, statements, body: "lamp", seconds: 1, request });

      const staged = stage([turn("raise", 30, 70), turn("glow", 0.2, 0.9)]);
      assert.ok(staged.success, JSON.stringify(staged.success ? null : staged.errors));
      const reader = compiler.parts.prepare("lamp", request);
      assert.ok(reader.success);
      for (const [second, raise, echo, glow] of [[0, 30, 15, 0.2], [1, 70, 35, 0.9]] as const) {
        const read = staged.value.sample(second);
        assert.ok(read.success);
        const { values, ports } = read.value;
        assert.ok(nclose(values.raise!, raise, 1e-3), JSON.stringify(values));
        assert.ok(nclose(values.echo!, echo, 1e-3), JSON.stringify(values));
        assert.ok(nclose(values.glow!, glow, 1e-3), JSON.stringify(values));
        // The pose reader of the declaration is the other way to the same places.
        const posed = reader.value.pose({ raise, glow });
        assert.ok(posed.success);
        for (const name of request.ports)
          for (const i of [0, 1, 2] as const)
            assert.ok(nclose(ports[name]!.xyz[i], posed.value.ports[name]!.xyz[i], 1e-5), `${name} at ${second} s`);
      }

      // A follower takes no value of its own.
      const told = stage([turn("echo", 15, 20)]);
      assert.ok(!told.success);
      assert.deepEqual([...new Set(told.errors.map(({ kind }) => kind))], ["unsupported"]);
      staged.value.close();
      reader.value.close();
    } finally {
      compiler.close();
    }
  });

  test("a prepared reader refuses a move against a shut latch only where it is told the pose that the move leaves", (): void => {
    const gate: IAutoMoviePartModel = {
      type: "part-model",
      id: "gate",
      root: {
        part: {
          type: "assembly",
          base: "post",
          uses: {
            post: { part: block(0.1, 1, 0.1, { pin: port(0, 0, 0) }) },
            leaf: { part: block(0.8, 0.8, 0.05, { pin: port(-0.4, 0, 0) }) },
          },
          joins: { swing: { type: "hinge", from: ref("post", "pin"), to: ref("leaf", "pin"), range: [0, 90] } },
          ports: {},
          controls: { swing: { joint: "swing" }, brake: { channel: "brake" } },
          rig: {
            channels: [{ id: "brake", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
            couplings: [{ type: "latch", id: "hold", locked: { of: "swing" }, by: { of: "brake" }, free: { least: 0, most: 0.5 } }],
          },
        },
      },
    };
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([gate]).success);
      const reader = compiler.parts.prepare("gate", { ports: [], controls: ["swing", "brake"] });
      assert.ok(reader.success, JSON.stringify(reader.success ? null : reader.errors));
      const [shut, moved] = [{ swing: 60, brake: 1 }, { swing: 20, brake: 1 }];
      const read = (from?: Readonly<Record<string, number>>) => {
        const posed = reader.value.pose(moved, from);
        return [posed.value?.values.swing, posed.success ? [] : posed.errors.map(({ kind }) => kind)];
      };
      assert.deepEqual(read(), [20, []]);
      assert.deepEqual(read(shut), [60, ["conflict"]]);
      assert.deepEqual(read({ swing: 60, brake: 0 }), [20, []]);
      reader.value.close();
    } finally {
      compiler.close();
    }
  });

  test("scene stages space replacement and timed detachable attachment releasing with linear and angular momentum", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const carrierModel: IAutoMoviePartModel = {
        type: "part-model",
        id: "carrier",
        root: {
          part: block(0.4, 0.1, 0.4, {
            hub: port(0, 0, 0.5, "support"),
            base: port(0, -0.05, 0, "base"),
          }),
        },
      };
      const wheelModel: IAutoMoviePartModel = {
        type: "part-model",
        id: "wheel",
        root: {
          part: block(0.2, 0.2, 0.2, {
            mount: port(0, 0, 0, "base"),
            rim: port(0.1, 0, 0, "both"),
          }),
        },
      };
      assert.ok(compiler.parts.replace([carrierModel, wheelModel]).success);

      const room: IAutoMoviePartSpace = {
        type: "space",
        id: "room",
        places: [
          {
            name: "carrierPlace",
            // Turned by -2 rad about +Y, half of which stands in the quaternion.
            frame: { xyz: [0, 2, 0], xyzw: [0, -SIN_1, 0, COS_1] },
            use: { part: { type: "reference", target: "part-model", id: "carrier" } },
          },
        ],
      };

      // The carrier goes at v = (1, 0, 0) m/s and turns at w = (0, 2, 0) rad/s. It holds the wheel at r = (0, 0, 0.5)
      // in its own axes over [0, 1) and stands unturned at the release, where v + w x r = (2, 0, 0) m/s.
      const attachment: IAutoMoviePartAttachment = {
        during: {
          type: "interval",
          from: { type: "instant", id: "drive/begin" },
          to: { type: "instant", id: "drive/release" },
        },
        support: { body: "carrier", port: "hub" },
        base: { body: "wheel", port: "mount" },
      };

      const driveGroup: IAutoMovieStagingGroup = {
        type: "group",
        id: "drive",
        statements: [
          { type: "instant", id: "begin", at: { type: "second", second: 0 } },
          { type: "instant", id: "release", at: { type: "second", second: 1 } },
          { type: "instant", id: "finish", at: { type: "second", second: 2 } },
          {
            type: "path",
            id: "glide",
            during: {
              type: "interval",
              from: { type: "instant", id: "begin" },
              to: { type: "instant", id: "finish" },
            },
            pace: { type: "keyed" },
            course: {
              type: "points",
              in: { type: "world" },
              frame: { type: "body", body: "carrier" },
              attitude: {
                type: "keyed",
                keys: (
                  [["begin", -SIN_1, COS_1], ["release", 0, 1], ["finish", SIN_1, COS_1]] as const
                ).map(([id, y, w]) => ({
                  at: { type: "instant", id },
                  rotation: { x: 0, y, z: 0, w },
                  rate: { x: 0, y: 360 / Math.PI, z: 0 },
                })),
              },
              points: (["begin", "release", "finish"] as const).map((id, x) => ({
                at: { type: "instant", id },
                place: { x, y: 2, z: 0 },
                velocity: { x: 1, y: 0, z: 0 },
              })),
            },
          },
        ],
      };

      const played = compiler.parts.scene({
        space: room,
        bodies: [
          {
            id: "carrier",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "carrier" },
            replaces: { path: ["carrierPlace"], iterations: [] },
          },
          {
            id: "wheel",
            fixed: false,
            rig: { type: "reference", target: "part-model", id: "wheel" },
          },
        ],
        bindings: [],
        attachments: [attachment],
        statements: [
          driveGroup,
          // An author may take the very name that the attachment below would get.
          {
            type: "group",
            id: String.raw`__part_attachment_["carrier",null,"hub","wheel","mount",{"type":"interval","from":{"type":"instant","id":"drive\u002fbegin"},"to":{"type":"instant","id":"drive\u002frelease"}}]`,
            statements: [],
          },
        ],
        seconds: 2,
        body: "wheel",
        request: { ports: ["rim"], controls: [] },
      });
      assert.ok(played.success, JSON.stringify(played.success ? null : played.errors));
      const play = played.value;
      try {
        const near = (actual: readonly number[], expected: readonly number[], tolerance: number): void => {
          for (const [i, one] of expected.entries())
            assert.ok(nclose(actual[i]!, one, tolerance), JSON.stringify({ actual, expected }));
        };

        // Both sides of the release have one place and one motion, and only the left one has a support.
        for (const [side, support] of [["left", "carrier"], ["right", undefined]] as const) {
          const read = play.world("wheel", 1, side);
          assert.ok(read.success);
          assert.equal(read.value.support, support);
          near(read.value.frame.xyz, [1, 2, 0.5], 1e-3);
          near(read.value.metresPerSecond, [2, 0, 0], 1e-2);
          near(read.value.radiansPerSecond, [0, 2, 0], 1e-2);
        }

        // Free for half a second: 2 m/s ahead, a fall of 9.81 * 0.5^2 / 2 m, and the turning goes on.
        const afterRelease = play.world("wheel", 1.5);
        assert.ok(afterRelease.success);
        assert.equal(afterRelease.value.support, undefined);
        near(afterRelease.value.frame.xyz, [2, 2 - 9.81 / 8, 0.5], 1e-2);
        near(afterRelease.value.metresPerSecond, [2, -9.81 / 2, 0], 1e-2);
        near(afterRelease.value.radiansPerSecond, [0, 2, 0], 1e-2);
      } finally {
        play.close();
      }
    } finally {
      compiler.close();
    }
  });

  test("Disambiguate public references across nested links sites and controls", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 } as const;
    const faceQuat = [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;

    // 1. A hand-written rig with a joint and a site of one name keeps its ids.
    const handRig: IAutoMovieRig = {
      type: "rig",
      id: "hand-rig",
      links: [
        { id: "root", mass: null, solids: [] },
        { id: "lever", mass: null, solids: [] },
      ],
      joints: [{
        id: "lever",
        parent: "root",
        child: "lever",
        frame: { position: { x: 0.2, y: 0, z: 0 }, rotation: still },
        motion: {
          type: "axes" as const,
          axes: [{ id: "travel", motion: "turn" as const, direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 45 }, rest: 0 }],
        },
      }],
      sites: [{
        id: "leverFace",
        on: { type: "link" as const, id: "lever", frame: { position: { x: 0, y: 0, z: 0.04 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } },
        surface: { type: "point" as const },
      }],
    };

    // 2. A gun-like part with joint `trigger` and site `triggerFace` (+Z outward normal),
    // wrapped alone and nested inside a rack that publishes `triggerFace` and `trigger`.
    const makeTriggerPart = (faceZ: number): IAutoMoviePart => ({
      type: "assembly",
      base: "receiver",
      uses: {
        receiver: { part: block(0.2, 0.05, 0.04, { mount: port(0, 0, 0), pivot: port(0.05, 0, 0) }) },
        blade: {
          part: {
            type: "leaf",
            element: {
              shape: { type: "box", width: 0.02, height: 0.04, depth: 0.01 },
              weight: { type: "density", kgPerM3: 500 },
            },
            ports: { hub: port(0, 0, 0) },
            sites: {
              triggerFace: { frame: { xyz: [0, 0, faceZ], xyzw: faceQuat }, surface: { type: "point" } },
            },
          },
        },
      },
      joins: {
        trigger: {
          type: "hinge",
          from: ref("receiver", "pivot"),
          to: ref("blade", "hub"),
          range: [0, 30],
        },
      },
      ports: { mount: ref("receiver", "mount") },
      sites: { triggerFace: ref("blade", "triggerFace") },
      controls: { trigger: { joint: "trigger" } },
    });

    // 3. A speaker part with a sound table and landmarks, instantiated twice inside a console.
    const makeSpeakerPart = (coneTravel: number): IAutoMoviePart => ({
      type: "assembly",
      base: "box",
      uses: {
        box: { part: block(0.2, 0.2, 0.2, { mount: port(0, -0.1, 0), mountCone: port(0, 0, 0.1) }) },
        cone: {
          part: {
            type: "leaf",
            element: {
              shape: { type: "box", width: 0.1, height: 0.1, depth: 0.02 },
              weight: { type: "density", kgPerM3: 500 },
            },
            ports: { hub: port(0, 0, 0) },
            sites: { emit: { frame: { xyz: [0, 0, 0.01], xyzw: faceQuat }, surface: { type: "point" } } },
          },
        },
      },
      joins: {
        cone: {
          type: "slide",
          from: ref("box", "mountCone"),
          to: ref("cone", "hub"),
          range: [0, coneTravel],
        },
      },
      ports: { mount: ref("box", "mount") },
      sites: { emit: ref("cone", "emit") },
      controls: { cone: { joint: "cone" } },
      rig: {
        sounds: [{ id: "hum", values: [{ of: "cone", value: 0.01 }] }],
        landmarks: [{
          id: "acoustic",
          label: "Speaker acoustic points",
          points: [
            { id: "origin", source: [{ type: "joint", joint: "root", weight: 1 }] },
            { id: "voice", source: [{ type: "joint", joint: "emit", weight: 1 }] },
          ],
          layers: [],
        }],
      },
    });

    const gunModel: IAutoMoviePartModel = {
      type: "part-model",
      id: "gun",
      root: { part: makeTriggerPart(0.03) },
    };
    const rackModel: IAutoMoviePartModel = {
      type: "part-model",
      id: "rack",
      root: {
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: block(0.6, 0.04, 0.2, { slot: port(0.5, 0, 0) }) },
            gun: { part: { type: "reference", target: "part-model", id: "gun" } },
          },
          joins: {
            hold: { type: "fixed", from: ref("frame", "slot"), to: ref("gun", "mount") },
          },
          ports: {},
          sites: { triggerFace: ref("gun", "triggerFace") },
          controls: { trigger: ref("gun", "trigger") },
        },
      },
    };
    const closedRackModel: IAutoMoviePartModel = {
      type: "part-model",
      id: "closed-rack",
      root: {
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: block(0.6, 0.04, 0.2, { slot: port(0.5, 0, 0) }) },
            gun: { part: { type: "reference", target: "part-model", id: "gun" } },
          },
          joins: {
            hold: { type: "fixed", from: ref("frame", "slot"), to: ref("gun", "mount") },
          },
          ports: {},
        },
      },
    };
    const speakerModel: IAutoMoviePartModel = {
      type: "part-model",
      id: "speaker",
      root: { part: makeSpeakerPart(0.02) },
    };
    const consoleModel: IAutoMoviePartModel = {
      type: "part-model",
      id: "console",
      root: {
        part: {
          type: "assembly",
          base: "desk",
          uses: {
            desk: { part: block(2, 0.1, 0.6, { leftSlot: port(-0.5, 0.05, 0), rightSlot: port(0.5, 0.05, 0) }) },
            left: { part: { type: "reference", target: "part-model", id: "speaker" } },
            right: { part: { type: "reference", target: "part-model", id: "speaker" } },
          },
          joins: {
            mountLeft: { type: "fixed", from: ref("desk", "leftSlot"), to: ref("left", "mount") },
            mountRight: { type: "fixed", from: ref("desk", "rightSlot"), to: ref("right", "mount") },
          },
          ports: {},
          sites: { leftEmit: ref("left", "emit"), rightEmit: ref("right", "emit") },
          controls: { leftCone: ref("left", "cone"), rightCone: ref("right", "cone") },
        },
      },
    };
    const markerModel: IAutoMoviePartModel = {
      type: "part-model",
      id: "marker",
      root: { part: block(0.05, 0.05, 0.05, { origin: port(0, 0, 0) }) },
    };

    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.replace([handRig, gunModel, rackModel, closedRackModel, speakerModel, consoleModel, markerModel]).success);

    // Hand-written rig keeps its ids (link `lever` and site `leverFace`).
    const handStaging: IAutoMovieStaging = {
      type: "staging",
      id: "hand-check",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: null,
      bodies: [
        { id: "hand", fixed: true, rig: { type: "reference", target: "rig", id: "hand-rig" }, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
        { id: "pin", fixed: true, rig: { type: "reference", target: "part-model", id: "marker" }, start: { in: { type: "body", body: "hand", frame: "leverFace" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
      ],
      statements: [{ type: "instant", id: "done", at: { type: "second", second: 1 } }],
      end: { type: "instant", id: "done" },
    };
    const handMoved = compiler.staging.motion({ staging: handStaging });
    assert.ok(handMoved.success, JSON.stringify(handMoved.success ? null : handMoved.errors));
    const handReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: handMoved.value });
    assert.ok(handReader.success);
    const handPin = handReader.value.read({ second: 0, side: "left", rates: false }).bodies[1];
    assert.ok(handPin?.type === "present");
    assert.ok(nclose(handPin.frames[0]!, 0.2, 1e-6) && nclose(handPin.frames[2]!, 0.04, 1e-6));

    // Gun alone vs nested in `rack`: `triggerFace` reaches the same face (+Z normal), shifted by mount offset 0.5 m.
    const measureFace = (modelId: string, frame: string) => {
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: `face-${modelId}-${frame}`,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: 0, z: 0 },
        clearance: null,
        bodies: [
          { id: "holder", fixed: true, rig: { type: "reference", target: "part-model", id: modelId }, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
          { id: "finger", fixed: true, rig: { type: "reference", target: "part-model", id: "marker" }, start: { in: { type: "body", body: "holder", frame }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
        ],
        statements: [{ type: "instant", id: "done", at: { type: "second", second: 1 } }],
        end: { type: "instant", id: "done" },
      };
      return compiler.staging.motion({ staging });
    };
    const gunAlone = measureFace("gun", "triggerFace");
    const gunInRack = measureFace("rack", "triggerFace");
    assert.ok(gunAlone.success, JSON.stringify(gunAlone.success ? null : gunAlone.errors));
    assert.ok(gunInRack.success, JSON.stringify(gunInRack.success ? null : gunInRack.errors));
    const readFinger = (m: typeof gunAlone.value) => {
      const r = AutoMovieKinematicsMotionPlaying.prepare({ motion: m });
      assert.ok(r.success);
      const b = r.value.read({ second: 0, side: "left", rates: false }).bodies[1];
      assert.ok(b?.type === "present");
      return b.frames;
    };
    const aloneFrames = readFinger(gunAlone.value);
    const rackFrames = readFinger(gunInRack.value);
    assert.ok(nclose(aloneFrames[0]!, 0.05, 1e-6) && nclose(aloneFrames[2]!, 0.03, 1e-6));
    assert.ok(nclose(rackFrames[0]!, 0.55, 1e-6) && nclose(rackFrames[2]!, 0.03, 1e-6));
    for (const i of [3, 4, 5, 6] as const) assert.ok(nclose(aloneFrames[i]!, rackFrames[i]!, 1e-6));

    // Rack that publishes no `triggerFace` refuses both `triggerFace` and private nested path `gun:trigger`.
    for (const badFrame of ["triggerFace", "gun:trigger"]) {
      const refused = measureFace("closed-rack", badFrame);
      assert.equal(refused.success, false, `closed-rack must refuse "${badFrame}"`);
      assert.equal(refused.errors.length, 1, JSON.stringify(refused.errors));
      assert.equal(refused.errors[0]!.kind, "reference");
    }

    // Two nested speakers with one sound table and nested landmarks compile with distinct scoped ids.
    const consoleRig = compiler.model.product(
      { type: "reference", target: "part-model", id: "console" },
      { type: "statedRig" },
    );
    assert.ok(consoleRig.success && consoleRig.value !== null, JSON.stringify(consoleRig.success ? null : consoleRig.errors));
    const soundCoords = (consoleRig.value.sounds ?? []).flatMap((s) => s.values.map((v) => v.of)).sort();
    assert.deepEqual(soundCoords, ["left:cone", "right:cone"]);
    assert.equal((consoleRig.value.landmarks ?? []).length, 2);

    // Replacing `gun` preserves the address `triggerFace` on `rack` and updates its position cleanly.
    const replacedGun: IAutoMoviePartModel = {
      type: "part-model",
      id: "gun",
      root: { part: makeTriggerPart(0.06) },
    };
    assert.ok(compiler.parts.update(replacedGun).success);
    const afterReplace = measureFace("rack", "triggerFace");
    assert.ok(afterReplace.success, JSON.stringify(afterReplace.success ? null : afterReplace.errors));
    const replacedFrames = readFinger(afterReplace.value);
    assert.ok(nclose(replacedFrames[0]!, 0.55, 1e-6) && nclose(replacedFrames[2]!, 0.06, 1e-6));
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.replace([replacedGun, rackModel, markerModel]).success);
    const freshAfterReplace = fresh.staging.motion({
      staging: {
        type: "staging",
        id: "face-rack-triggerFace",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: 0, z: 0 },
        clearance: null,
        bodies: [
          { id: "holder", fixed: true, rig: { type: "reference", target: "part-model", id: "rack" }, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
          { id: "finger", fixed: true, rig: { type: "reference", target: "part-model", id: "marker" }, start: { in: { type: "body", body: "holder", frame: "triggerFace" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
        ],
        statements: [{ type: "instant", id: "done", at: { type: "second", second: 1 } }],
        end: { type: "instant", id: "done" },
      },
    });
    assert.ok(freshAfterReplace.success);
    assert.deepEqual(readFinger(afterReplace.value), readFinger(freshAfterReplace.value));

    // Work check: N = 8 and N = 16 frame references on one body each compile the 3 distinct models once
    // (rack, gun, marker), never scaling with N, and a warm registered staging compiles 0 additional times.
    for (const count of [8, 16] as const) {
      runs.length = 0;
      const multiStaging: IAutoMovieStaging = {
        type: "staging",
        id: `multi-frame-work-${count}`,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: 0, z: 0 },
        clearance: null,
        bodies: [
          { id: "holder", fixed: true, rig: { type: "reference", target: "part-model", id: "rack" }, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } } },
          ...Array.from({ length: count }, (_, i) => ({
            id: `pin${i}`,
            fixed: true,
            rig: { type: "reference" as const, target: "part-model" as const, id: "marker" },
            start: { in: { type: "body" as const, body: "holder", frame: "triggerFace" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          })),
        ],
        statements: [{ type: "instant", id: "done", at: { type: "second", second: 1 } }],
        end: { type: "instant", id: "done" },
      };
      assert.ok(compiler.add(multiStaging).success);
      const multi = compiler.staging.motion({ staging: multiStaging.id });
      assert.ok(multi.success, JSON.stringify(multi.success ? null : multi.errors));
      assert.equal(runs.filter((name) => name === "partModel.compile").length, count === 8 ? 3 : 0);
    }
  });

  test("AST-UT-07 · Select model transforms by requested ports while retaining control validation (#8563)", (): void => {
    const runCase = (ports: readonly string[]) => {
      const executed: string[] = [];
      using compiler = new AutoMovieCompiler({
        observe: ({ type, name }) => {
          if (type === "execute") executed.push(name);
        },
      });
      const rev1 = compiler.parts.replace([makeIndicatorPanel()]);
      assert.ok(rev1.success && rev1.value === 1);
      const prepared = compiler.parts.prepare("instrument", {
        ports,
        controls: ["lhs", "rhs"],
      });
      assert.ok(prepared.success);
      const reader = prepared.value;
      try {
        const rest = reader.pose({});
        const quarter = reader.pose({ lhs: 90, rhs: 90 });
        const restAgain = reader.pose({});
        const unknown = reader.pose({ lhs: 90, rhs: 90, nonexistent: 15 });
        assert.ok(rest.success && quarter.success && restAgain.success);
        assert.equal(quarter.value.values.lhs, 90);
        assert.equal(quarter.value.values.rhs, 90);
        assert.ok(nclose(quarter.value.ports.leftMark!.xyz[0], -0.15, 1e-9));
        assert.ok(nclose(quarter.value.ports.leftMark!.xyz[1], 0.08, 1e-9));
        assert.ok(nclose(quarter.value.ports.leftMark!.xyz[2], -0.05, 1e-9));
        if (ports.includes("rightMark")) {
          assert.ok(nclose(quarter.value.ports.rightMark!.xyz[0], 0.15, 1e-9));
          assert.ok(nclose(quarter.value.ports.rightMark!.xyz[1], 0.08, 1e-9));
          assert.ok(nclose(quarter.value.ports.rightMark!.xyz[2], -0.05, 1e-9));
        } else {
          assert.equal("rightMark" in quarter.value.ports, false);
        }
        assert.equal(unknown.success, false);
        assert.equal(unknown.errors[0]?.kind, "reference");
        assert.ok(unknown.value !== null && unknown.value.values.lhs === 90 && unknown.value.values.rhs === 90);
        // Zero mass/properties aggregation queries executed on direct parts.prepare path.
        assert.equal(executed.some((n) => n.includes("properties") || n.includes("mass")), false);

        // Interleave a new revision on the compiler: retained rev1 reader stays isolated.
        assert.ok(compiler.parts.replace([]).success);
        const afterEdit = reader.pose({ lhs: 90, rhs: 90 });
        assert.ok(afterEdit.success);
        assert.deepEqual(afterEdit.value, quarter.value);
      } finally {
        reader.close();
      }
    };

    runCase(["leftMark"]);
    runCase(["leftMark", "rightMark"]);
  });

  test("Preserve inherited, overridden, copy and referenced detail across nested parts (#7949)", (): void => {
    const plainLeaf = (w: number): IAutoMoviePart => ({
      type: "leaf",
      element: {
        shape: { type: "box", width: w, height: 0.1, depth: 0.1 },
        weight: { type: "measured", kg: 0.5 },
      },
      ports: {
        mount: port(0, -0.05, 0),
        top: port(0, 0.05, 0),
      },
    });
    const referencedChild: IAutoMoviePartModel = {
      type: "part-model",
      id: "detail-ref-child",
      root: { part: plainLeaf(0.12) },
    };
    const lowRefChild: IAutoMoviePartModel = {
      type: "part-model",
      id: "detail-low-child",
      root: { part: plainLeaf(0.14), detail: "low" },
    };
    const wrapperHigh: IAutoMoviePartModel = {
      type: "part-model",
      id: "detail-wrapper-high",
      root: {
        detail: "high",
        part: {
          type: "assembly",
          base: "base",
          uses: {
            base: { part: plainLeaf(0.4) },
            inheritedRef: { part: { type: "reference", target: "part-model", id: "detail-ref-child" } },
            explicitLowChild: { part: plainLeaf(0.1), detail: "low" },
            explicitLowRef: { part: { type: "reference", target: "part-model", id: "detail-low-child" } },
          },
          joins: {
            j1: { type: "fixed", from: ref("base", "top"), to: ref("inheritedRef", "mount") },
            j2: { type: "fixed", from: ref("base", "top"), to: ref("explicitLowChild", "mount") },
            j3: { type: "fixed", from: ref("base", "top"), to: ref("explicitLowRef", "mount") },
          },
          ports: { mount: ref("base", "mount") },
        },
      },
    };
    const wrapperLow: IAutoMoviePartModel = {
      type: "part-model",
      id: "detail-wrapper-low",
      root: {
        detail: "low",
        part: {
          type: "assembly",
          base: "base",
          uses: {
            base: { part: plainLeaf(0.4) },
            inheritedRef: { part: { type: "reference", target: "part-model", id: "detail-ref-child" } },
            explicitHighChild: { part: plainLeaf(0.1), detail: "high" },
          },
          joins: {
            j1: { type: "fixed", from: ref("base", "top"), to: ref("inheritedRef", "mount") },
            j2: { type: "fixed", from: ref("base", "top"), to: ref("explicitHighChild", "mount") },
          },
          ports: { mount: ref("base", "mount") },
        },
      },
    };

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([referencedChild, lowRefChild, wrapperHigh, wrapperLow]).success);

    // Outer `detail: "high"` propagates to omitted inline `base` and omitted `inheritedRef`,
    // while explicit `detail: "low"` (inline and referenced root) stays low with zero high-detail warnings.
    const highAppearance = compiler.model.product(
      { type: "reference", target: "part-model", id: "detail-wrapper-high" },
      { type: "scene" },
    );
    assert.ok(highAppearance.success, JSON.stringify(highAppearance.success ? null : highAppearance.errors));
    const highWarnings = (highAppearance.warnings ?? []).filter(
      (w) => w.kind === "missing" && w.reason.includes("High detail requested"),
    );
    assert.equal(highWarnings.length, 2, JSON.stringify(highWarnings));

    // Outer `detail: "low"` leaves omitted `base` and omitted `inheritedRef` at low,
    // while explicit `detail: "high"` child triggers exactly one missing-drawing warning.
    const lowAppearance = compiler.model.product(
      { type: "reference", target: "part-model", id: "detail-wrapper-low" },
      { type: "scene" },
    );
    assert.ok(lowAppearance.success, JSON.stringify(lowAppearance.success ? null : lowAppearance.errors));
    const lowWarnings = (lowAppearance.warnings ?? []).filter(
      (w) => w.kind === "missing" && w.reason.includes("High detail requested"),
    );
    assert.equal(lowWarnings.length, 1, JSON.stringify(lowWarnings));
  });

  test("Bound nested and repeated template compilation and local edit counts through Compiler (#8844)", (): void => {
    const makeBolt = (): IAutoMoviePartModel => ({
      type: "part-model",
      id: "t8844-bolt",
      root: {
        draw: { family: "bolt", units: { w: "m" }, fixed: { w: 0.04 } },
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: { dimension: "w" }, height: 0.02, depth: 0.02 },
            weight: { type: "density", kgPerM3: 7800 },
          },
          ports: { seat: port(0, -0.01, 0) },
        },
      },
    });
    const makeBracket = (): IAutoMoviePartModel => ({
      type: "part-model",
      id: "t8844-bracket",
      root: {
        draw: { family: "bracket", units: { w: "m" }, fixed: { w: 0.04 } },
        part: {
          type: "assembly",
          base: "plate",
          uses: {
            plate: {
              part: block(0.12, 0.02, 0.08, {
                mount: port(0, -0.01, 0),
                b0: port(-0.03, 0.01, 0),
                b1: port(0.03, 0.01, 0),
              }),
            },
            bolts: {
              part: { type: "reference", target: "part-model", id: "t8844-bolt" },
              bindings: { w: { dimension: "w" } },
              copies: [{ key: "left" }, { key: "right" }],
            },
          },
          joins: {
            j0: { type: "fixed", from: ref("plate", "b0"), to: ref("bolts", "seat", "left") },
            j1: { type: "fixed", from: ref("plate", "b1"), to: ref("bolts", "seat", "right") },
          },
          ports: { mount: ref("plate", "mount") },
        },
      },
    });
    const makeRack = (widths: readonly number[]): IAutoMoviePartModel => {
      const n = widths.length;
      const railPorts: Record<string, IAutoMoviePartPort> = { origin: port(0, -0.01, 0) };
      const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
      for (let i = 0; i < n; ++i) {
        railPorts[`s${i}`] = port(i * 0.2, 0.01, 0);
        joins[`j${i}`] = {
          type: "fixed",
          from: ref("rail", `s${i}`),
          to: ref("brackets", "mount", `k${i}`),
        };
      }
      return {
        type: "part-model",
        id: "t8844-rack",
        root: {
          part: {
            type: "assembly",
            base: "rail",
            uses: {
              rail: { part: block(n * 0.2 + 0.2, 0.02, 0.1, railPorts) },
              brackets: {
                part: { type: "reference", target: "part-model", id: "t8844-bracket" },
                copies: widths.map((w, i) => ({ key: `k${i}`, values: { w } })),
              },
            },
            joins,
            ports: { origin: ref("rail", "origin") },
          },
        },
      };
    };

    for (const copyCount of [8, 16] as const) {
      const equalWidths = Array.from({ length: copyCount }, () => 0.04);
      const execs: string[] = [];
      const count = (name: string): number => execs.filter((n) => n === name).length;
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") execs.push(name);
        },
      });
      assert.ok(compiler.parts.replace([makeBolt(), makeBracket(), makeRack(equalWidths)]).success);

      // 1. Cold equal-copy compilation: O(1) in copy count (3 compiles: rack + bracket + bolt, 0 mass).
      execs.length = 0;
      const extCold = compiler.model.product(
        { type: "reference", target: "part-model", id: "t8844-rack" },
        { type: "restExtent" },
      );
      assert.ok(extCold.success && extCold.value !== null, JSON.stringify(extCold.success ? null : extCold.errors));
      assert.equal(count("partModel.compile"), 3);
      assert.equal(count("partModel.bind"), 3);
      assert.equal(count("partModel.bodyMass"), 0);
      assert.equal(count("partModel.mass"), 0);

      // Warm repeat performs zero executions.
      execs.length = 0;
      const extWarm = compiler.model.product(
        { type: "reference", target: "part-model", id: "t8844-rack" },
        { type: "restExtent" },
      );
      assert.deepEqual(extWarm, extCold);
      assert.equal(execs.length, 0);

      // 2. Local edit to ONE copy (`k[N-1]`): recompiles ONLY rack + the 1 changed bracket/bolt pair (3, never N).
      const editedWidths = equalWidths.map((w, i) => (i === copyCount - 1 ? 0.08 : w));
      assert.ok(compiler.parts.update(makeRack(editedWidths)).success);
      execs.length = 0;
      const extEdited = compiler.model.product(
        { type: "reference", target: "part-model", id: "t8844-rack" },
        { type: "restExtent" },
      );
      assert.ok(extEdited.success && extEdited.value !== null);
      assert.equal(count("partModel.compile"), 3);
      assert.equal(count("partModel.bodyMass"), 0);
      assert.equal(count("partModel.mass"), 0);

      using freshEdited = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(freshEdited.parts.replace([makeBolt(), makeBracket(), makeRack(editedWidths)]).success);
      assert.deepEqual(
        extEdited,
        freshEdited.model.product(
          { type: "reference", target: "part-model", id: "t8844-rack" },
          { type: "restExtent" },
        ),
      );

      // Undo restores exact cold extent without recompiling unchanged equal templates.
      assert.ok(compiler.parts.update(makeRack(equalWidths)).success);
      execs.length = 0;
      const extUndo = compiler.model.product(
        { type: "reference", target: "part-model", id: "t8844-rack" },
        { type: "restExtent" },
      );
      assert.deepEqual(extUndo, extCold);
      assert.ok(count("partModel.compile") <= 1);

      // 3. Demand-gated mass control: dimensions runs bodyMass only; properties runs model mass.
      execs.length = 0;
      const dims = compiler.model.product(
        { type: "reference", target: "part-model", id: "t8844-rack" },
        { type: "dimensions" },
      );
      assert.ok(dims.success && dims.value !== null);
      assert.equal(count("partModel.bodyMass"), 1);
      assert.equal(count("partModel.mass"), 0);

      execs.length = 0;
      const props = compiler.model.product(
        { type: "reference", target: "part-model", id: "t8844-rack" },
        { type: "properties" },
      );
      assert.ok(props.success && props.value !== null);
      assert.equal(count("partModel.mass"), 1);

      // 4. Positive control: distinct widths across all N copies scale compilation linearly (1 + 2N).
      const distinctWidths = Array.from({ length: copyCount }, (_, i) => 0.03 + i * 0.004);
      const distinctExecs: string[] = [];
      using distinctCompiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") distinctExecs.push(name);
        },
      });
      assert.ok(distinctCompiler.parts.replace([makeBolt(), makeBracket(), makeRack(distinctWidths)]).success);
      const extDistinct = distinctCompiler.model.product(
        { type: "reference", target: "part-model", id: "t8844-rack" },
        { type: "restExtent" },
      );
      assert.ok(extDistinct.success && extDistinct.value !== null);
      assert.equal(
        distinctExecs.filter((n) => n === "partModel.compile").length,
        1 + 2 * copyCount,
      );
    }
  });

  test("Exposes posed drawn-only web meshes via parts.prepare.webs and model.product(webs) (#8841)", (): void => {
    const awning: IAutoMoviePartModel = {
      type: "part-model",
      id: "t8841-awning",
      root: {
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: {
              part: block(0.1, 0.4, 0.1, {
                hinge: port(0, 0.2, 0),
                bottom: port(0, -0.2, 0),
              }),
            },
            arm: {
              part: block(0.1, 0.4, 0.1, {
                pivot: port(0, -0.2, 0),
                tip: port(0, 0.2, 0),
              }),
            },
          },
          joins: {
            open: {
              type: "hinge",
              from: { use: "frame", name: "hinge" },
              to: { use: "arm", name: "pivot" },
              range: [0, 90],
              home: 0,
            },
          },
          controls: { open: { joint: "open" } },
          ports: {
            frameBottom: { use: "frame", name: "bottom" },
            armTip: { use: "arm", name: "tip" },
          },
          webs: {
            canopy: {
              lines: [
                [
                  { at: { use: "frame", name: "bottom" }, offset: [-0.1, 0, 0] },
                  { at: { use: "frame", name: "bottom" }, offset: [0.1, 0, 0] },
                ],
                [
                  { at: { use: "arm", name: "tip" }, offset: [-0.1, 0, 0] },
                  { at: { use: "arm", name: "tip" }, offset: [0.1, 0, 0] },
                ],
              ],
              color: "#cc4422",
              roughness: 0.7,
            },
          },
        },
      },
    };

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([awning]).success);

    // 1. Unified model product `webs` exposes compiled web specs with zero solids/mass added.
    const webSpecs = compiler.model.product(
      { type: "reference", target: "part-model", id: "t8841-awning" },
      { type: "webs" },
    );
    assert.ok(webSpecs.success && webSpecs.value.length === 1);
    const canopySpec = webSpecs.value[0]!;
    assert.equal(canopySpec.rows, 2);
    assert.equal(canopySpec.cols, 2);
    assert.equal(canopySpec.anchors.length, 4);

    // 2. Prepared part reader evaluates posed webs at rest (0 deg), midpoint (45 deg), and end (90 deg).
    const prepared = compiler.parts.prepare("t8841-awning", {
      ports: ["frameBottom", "armTip"],
      controls: ["open"],
    });
    assert.ok(prepared.success && prepared.value !== null);
    assert.ok(prepared.value.webs !== undefined);

    const restWebs = prepared.value.webs!({ open: 0 });
    const midWebs = prepared.value.webs!({ open: 45 });
    const endWebs = prepared.value.webs!({ open: 90 });
    assert.ok(restWebs.success && midWebs.success && endWebs.success);

    const restMesh = restWebs.value[canopySpec.partId];
    const midMesh = midWebs.value[canopySpec.partId];
    const endMesh = endWebs.value[canopySpec.partId];
    assert.ok(restMesh && midMesh && endMesh);
    assert.ok(restMesh.positions.length > 0 && restMesh.indices !== null && restMesh.indices.length > 0);

    // Verify arm-tip vertices actually move between 0, 45, and 90 deg while frame-bottom stays fixed.
    const maxDelta = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
      let best = 0;
      for (let i = 0; i < a.length; ++i) best = Math.max(best, Math.abs(a[i]! - b[i]!));
      return best;
    };
    assert.ok(maxDelta(restMesh.positions, midMesh.positions) > 0.05);
    assert.ok(maxDelta(midMesh.positions, endMesh.positions) > 0.05);

    // 3. Closed reader returns stale error.
    prepared.value.close();
    const afterClose = prepared.value.webs!({ open: 0 });
    assert.equal(afterClose.success, false);
    assert.equal(afterClose.errors[0]?.kind, "stale");
  });
});

test("interleaved part replacements keep original indexes and first locations through undo", () => {
  const part = (id: string, width: number, line: number): IAutoMoviePartModel => ({
    type: "part-model", id, location: { file: "mixed.ts", line, column: 1 },
    root: { part: block(width, 1, 1, { p: port(0, 0, 0) }) },
  });
  using compiler = new AutoMovieCompiler();
  const initial = [part("old", 1, 1), part("removed", 2, 2)];
  assert.ok(compiler.replace([box(4), ...initial]).success);
  const pin = compiler.pin();
  const mass = (id: string) => ({ target: "part-model", id } as const);
  const product = { type: "properties" } as const;
  try {
    const before = pin.model.product(mass("old"), product);
    assert.ok(before.success && before.value?.mass === 500);
    const next = [part("new", 3, 3), part("old", 4, 4)];
    const duplicates = [part("new", 5, 5), part("old", 6, 6), part("new", 7, 7)];
    const result = compiler.parts.replace([...next, ...duplicates]);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error) => {
      assert.ok(error.domain === "compiler");
      return [error.kind, error.segments, error.sources];
    }),
      duplicates.map((item, i) => ["duplicate", [i + 2, "id"], [next[i % 2]!.location, item.location]]));
    using fresh = new AutoMovieCompiler();
    assert.ok(fresh.replace([box(4), ...next]).success);
    for (const id of ["new", "old", "removed"]) {
      const actual = compiler.model.product(mass(id), product);
      assert.deepEqual(actual, fresh.model.product(mass(id), product));
      if (id === "removed") assert.ok(!actual.success);
      else assert.ok(actual.success && actual.value?.mass === (id === "old" ? 2000 : 1500));
    }
    assert.deepEqual(compiler.model.product("box", product), fresh.model.product("box", product));
    assert.deepEqual(pin.model.product(mass("old"), product), before);
    assert.ok(compiler.parts.replace(initial).success);
    assert.deepEqual(compiler.model.product(mass("old"), product), before);
    assert.ok(!compiler.model.product(mass("new"), product).success);
  } finally {
    pin.release();
  }
});

test("invalid identities and mixed insert and update failures retain input order", () => {
  using compiler = new AutoMovieCompiler();
  const make = (id: string): IAutoMoviePartModel => ({
    type: "part-model", id, root: { part: block(1, 1, 1, {}) },
  });
  assert.ok(compiler.parts.replace([make("b")]).success);
  const bad = (id: string) => ({ ...make(id), unsupported: Symbol(id) });
  const invalid = { ...make("a"), id: { toString() { assert.fail("an object is not an id"); } } };
  const result = compiler.parts.replace([
    bad("a"), bad("b"), make(""), invalid as unknown as IAutoMoviePartModel, make("a"), make("b"), make("c"),
  ]);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => {
    assert.ok(error.domain === "compiler");
    return [error.kind, error.segments];
  }), [
    ["unsupported", [0, "unsupported"]], ["unsupported", [1, "unsupported"]],
    ["range", [2, "id"]], ["range", [3, "id"]], ["duplicate", [4, "id"]], ["duplicate", [5, "id"]],
  ]);
  const read = (id: string) => compiler.model.product({ target: "part-model", id }, { type: "properties" });
  assert.ok(!read("a").success);
  const refused = read("b");
  assert.ok(!refused.success && refused.value?.mass === 500);
  assert.equal(read("c").value?.mass, 500);
  assert.ok(compiler.parts.replace([make("b"), make("c")]).success);
  assert.ok(read("b").success);
});
