import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type { IAutoMoviePartScene, IAutoMovieStagedMotion, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { cubeModel, saloonModel } from "../../test/saloonRooms";
import type { ICreatePartPlayProps } from "./ICreatePartPlayProps";
import { createPartPlay } from "./createPartPlay";

describe("createPartPlay per-body reader narrowing (C-I)", (): void => {
  test.each([8, 16])("prepares one moving link for %i ports per sample", (count) => {
    using compiler = new AutoMovieCompiler();
    const model = saloonModel();
    const { part } = model.root;
    assert.equal(part.type, "assembly");
    const aliases = Array.from({ length: count }, (_, i) => "port" + i);
    const ports = Object.fromEntries(aliases.map((name, i) => [
      name, { use: "leftLeaf", name: i % 2 === 0 ? "tip" : "hinge" },
    ]));
    const root = { ...model.root, part: { ...part, ports: { ...part.ports, ...ports } } };
    assert.ok(compiler.parts.replace([{ ...model, root }]).success);
    const prepare = vi.spyOn(AutoMovieGeometryRigidTransform, "prepareCompose");
    const relative = vi.spyOn(AutoMovieGeometryRigidTransform, "prepareRelative");
    try {
      const counts: number[][] = [];
      for (const names of [["mount"], [aliases[0]!, "mount", ...aliases]]) {
        const play = compiler.parts.scene(doorScene(names, ["left"]));
        assert.ok(play.success, JSON.stringify(play.success ? [] : play.errors));
        try {
          assert.ok(play.value.sample(0).success);
          prepare.mockClear();
          relative.mockClear();
          for (const second of [1, 0, 1]) {
            const sample = play.value.sample(second);
            assert.ok(sample.success);
            assert.deepEqual(Object.keys(sample.value.ports), [...new Set(names)]);
            assert.deepEqual(sample.value.ports.mount!.xyz, [0, 0, 0]);
            assert.ok(Math.abs(sample.value.values.left! - 90 * second) < 1e-6);
            if (names.length > 1) {
              for (const [i, name] of aliases.entries()) {
                const [x, y, z] = sample.value.ports[name]!.xyz;
                assert.ok(Math.abs(y - 1) < 1e-6);
                assert.ok(Math.abs(x + (i % 2 || second ? 0.45 : 0)) < 1e-6);
                assert.ok(Math.abs(Math.abs(z) - (i % 2 ? 0 : 0.45 * second)) < 1e-6);
              }
            }
          }
          counts.push([relative.mock.calls.length, prepare.mock.calls.length]);
        } finally {
          play.value.close();
        }
      }
      assert.deepEqual(counts, [[0, 0], [3, 3]]);
    } finally {
      prepare.mockRestore();
      relative.mockRestore();
    }
  });

  test("retains literal port and control names on moving playback", () => {
    using compiler = new AutoMovieCompiler();
    const model = saloonModel();
    const { part } = model.root;
    assert.equal(part.type, "assembly");
    const names = ["__proto__", "constructor"];
    const root = { ...model.root, part: { ...part,
      ports: Object.fromEntries(names.map((name) => [name, { use: "leftLeaf", name: "tip" }])),
      controls: { ...part.controls, ["__proto__"]: { joint: "leftSwing" }, constructor: { joint: "rightSwing" } },
    } };
    const added = compiler.parts.replace([{ ...model, root }]);
    assert.ok(added.success, JSON.stringify(added.success ? [] : added.errors));
    const play = compiler.parts.scene(doorScene(names, names));
    assert.ok(play.success, JSON.stringify(play.success ? [] : play.errors));
    try {
      const sample = play.value.sample(1);
      assert.ok(sample.success);
      const { ports, values } = sample.value;
      assert.deepEqual([Object.keys(ports), Object.keys(values)], [names, names]);
      assert.equal(Object.getPrototypeOf(ports), Object.prototype);
      assert.deepEqual(ports["__proto__"], ports["constructor"]);
      assert.ok(Math.abs(values["__proto__"]! - 90) < 1e-6);
      assert.equal(values["constructor"], 0);
    } finally {
      play.value.close();
    }
  });

  test.each([8, 16])("prepares only the requested riding branch among %i nested places", (count) => {
    using compose = vi.spyOn(AutoMovieGeometryEnvironment, "poseRidingPlaces");
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const visits = Array<number>(count).fill(0);
    const ridingPlaces = Array.from({ length: count }, (_, i): ICreatePartPlayProps.IRidingPlace => ({
      id: "deck" + i,
      get parent(): string | null {
        visits[i] = visits[i]! + 1;
        return i === 0 ? null : "deck" + (i - 1);
      },
      part: ["pier"], port: null,
      restOffset: { position: { x: 1, y: 0, z: 0 }, rotation },
      carrierBody: null, carrierLinkIndex: -1, carrierPortLocal: null,
      staticCarrierFrame: { position: { x: 0, y: 0, z: 0 }, rotation },
    }));
    const play = createPartPlay({
      revision: 1, duration: 1, targetBody: "pier", ridingPlaces,
      motion: {
        type: "staged-motion", staging: "pier", digest: "static",
        interval: { start: 0, end: 1 },
        bodies: [], curves: [], orders: [], relations: [], events: [], instants: [],
      },
      targetCompiled: { ports: {}, controls: {} } as unknown as IAutoMovieGeometryPartCompiled,
      request: { ports: [], controls: [] },
      checkClearance: () => ({ success: true, value: { type: "clear", minimumLowerBound: 1, interval: [0, 1], shape: "proxy" } }),
    });
    try {
      assert.equal(play.world("deck3", -1).success, false);
      assert.equal(compose.mock.calls.length, 0);
      const preparation = visits.reduce((sum, n) => sum + n, 0);
      const first = play.world("deck3", 1);
      assert.ok(first.success);
      assert.deepEqual(first.value.frame.xyz, [4, 0, 0]);
      assert.equal(preparation, 0);
      assert.ok(visits.slice(4).every((n) => n === 0));
      const cold = visits.reduce((sum, n) => sum + n, 0);
      visits.fill(0);
      const again = play.world("deck3", 0);
      assert.ok(again.success);
      assert.deepEqual(again.value.frame, first.value.frame);
      assert.notEqual(again.value.frame.xyz, first.value.frame.xyz);
      assert.notEqual(again.value.frame.xyzw, first.value.frame.xyzw);
      Reflect.set(first.value.frame.xyz, 0, -20);
      Reflect.set(first.value.frame.xyzw, 3, -1);
      for (const side of ["left", "right"] as const) {
        const sought = play.world("deck3", 0.75, side);
        assert.ok(sought.success);
        assert.deepEqual(sought.value.frame, { xyz: [4, 0, 0], xyzw: [0, 0, 0, 1] });
        assert.deepEqual(sought.value.metresPerSecond, [0, 0, 0]);
        assert.deepEqual(sought.value.radiansPerSecond, [0, 0, 0]);
      }
      assert.equal(play.world("deck3", 2).success, false);
      assert.equal(compose.mock.calls.length, 1);
      assert.ok(visits.reduce((sum, n) => sum + n, 0) < cold);
      const leaf = play.world("deck" + (count - 1), 0.5);
      assert.ok(leaf.success);
      assert.deepEqual(leaf.value.frame.xyz, [count, 0, 0]);
      assert.deepEqual(play.world("deck" + (count - 1), 0), leaf);
      assert.equal(compose.mock.calls.length, 2);
    } finally {
      play.close();
    }
    assert.equal(play.world("deck3", 0).success, false);
  });

  test.each([8, 16])("seeks either side of %i handoffs without scanning the preceding placements", (count) => {
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([cubeModel("cube", 0.2)]).success);
    const instant = (i: number) => ({ type: "instant", id: "at" + i } as const);
    const staging: IAutoMovieStaging = {
      type: "staging", id: "handoffs",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: instant(count),
      bodies: ["a", "b", "parcel"].map((id) => ({
        id, fixed: id !== "parcel",
        rig: { type: "reference", target: "part-model", id: "cube" },
        start: { in: { type: "world" }, place: {
          position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        } },
      })),
      statements: [
        ...Array.from({ length: count + 1 }, (_, i) => ({
          ...instant(i), at: { type: "second", second: i },
        } as const)),
        ...Array.from({ length: count }, (_, i) => ({
          type: "relation", id: "carry" + i, meet: "frames",
          during: { type: "interval", from: instant(i), to: instant(i + 1) },
          a: { type: "body", body: i % 2 ? "b" : "a" }, b: { type: "body", body: "parcel" },
        } as const)),
      ],
    };
    assert.ok(compiler.add(staging).success);
    const motion = compiler.staging.motion({ staging: staging.id });
    assert.ok(motion.success, JSON.stringify(!motion.success && motion.errors));
    const parcel = motion.value.bodies[2]!;
    assert.equal(parcel.placements.length, count);
    let visits = 0;
    const placements = parcel.placements.map((placement) => ({
      ...placement,
      get interval() {
        ++visits;
        return placement.interval;
      },
    }));
    const play = createPartPlay({
      revision: 1, duration: count, targetBody: "parcel",
      motion: { ...motion.value, bodies: [...motion.value.bodies.slice(0, 2), { ...parcel, placements }] },
      targetCompiled: { ports: {}, controls: {} } as unknown as IAutoMovieGeometryPartCompiled,
      request: { ports: [], controls: [] },
      checkClearance: () => ({ success: true, value: { type: "clear", minimumLowerBound: 1, interval: [0, count], shape: "proxy" } }),
    });
    try {
      assert.ok(play.sample(0).success);
      const probes: number[] = [];
      for (const [second, side, support] of [
        [count, "right", "b"], [1, "left", "a"], [1, "right", "b"],
        [count - 1, "left", "a"], [0, "left", "a"], [count - 0.5, "right", "b"],
      ] as const) {
        visits = 0;
        const world = play.world("parcel", second, side);
        assert.ok(world.success);
        assert.equal(world.value.support, support);
        assert.deepEqual(world.value.frame.xyz, [0, 0, 0]);
        probes.push(visits);
      }
      assert.ok(probes.every((n) => n <= Math.ceil(Math.log2(count)) + 1), JSON.stringify(probes));
    } finally {
      play.close();
    }
  });

  test("reads only the requested body and its holders on sample and world", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([cubeModel("cube", 0.2)]).success);
      const compiled = compiler.model.product({ target: "part-model", id: "cube" }, { type: "joints" });
      assert.ok(compiled.success);

      const still = { x: 0, y: 0, z: 0, w: 1 } as const;
      const bodyDecl = (id: string, x: number, fixed: boolean) => ({
        id,
        rig: { type: "reference" as const, target: "part-model" as const, id: "cube" },
        fixed,
        start: { in: { type: "world" as const }, place: { position: { x, y: 0, z: 0 }, rotation: still } },
      });
      const move = (id: string, body: string, toX: number) => ({
        type: "path" as const,
        id,
        during: { type: "interval" as const, from: { type: "instant" as const, id: "start" }, to: { type: "instant" as const, id: "end" } },
        pace: { type: "eased" as const },
        course: {
          type: "points" as const,
          frame: { type: "body" as const, body },
          in: { type: "world" as const },
          points: [{ place: { x: toX, y: 0, z: 0 } }],
          attitude: { type: "free" as const },
        },
      });
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: "narrow-bodies",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [
          bodyDecl("carrier", 0, true),
          bodyDecl("rider", 0, false),
          bodyDecl("b2", 2, true),
          bodyDecl("b3", 4, true),
          bodyDecl("b4", 6, true),
          bodyDecl("b5", 8, true),
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
          move("m0", "carrier", 1),
          {
            type: "relation",
            id: "carry",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
            meet: "frames",
            a: { type: "body", body: "carrier" },
            b: { type: "body", body: "rider" },
          },
          move("m2", "b2", 3),
          move("m3", "b3", 5),
          move("m4", "b4", 7),
          move("m5", "b5", 9),
        ],
      };
      assert.ok(compiler.add(staging).success);
      const motionResult = compiler.staging.motion({ staging: "narrow-bodies" });
      assert.ok(motionResult.success && motionResult.value !== null);
      const baseMotion: IAutoMovieStagedMotion = motionResult.value;

      // Wrap curves owned exclusively by unrelated bodies b2..b5 so any read increments the counter.
      const usedByCarrierOrRider: Set<number> = new Set();
      for (const idx of [0, 1]) {
        const body = baseMotion.bodies[idx]!;
        for (const p of [...body.placements, ...(body.parted ?? [])]) {
          usedByCarrierOrRider.add(p.place);
          usedByCarrierOrRider.add(p.attitude);
        }
        for (const c of body.coordinates) usedByCarrierOrRider.add(c);
      }
      let unrelatedCurveReads: number = 0;
      const trackedMotion: IAutoMovieStagedMotion = {
        ...baseMotion,
        curves: baseMotion.curves.map((curve, index) => {
          if (usedByCarrierOrRider.has(index)) return curve;
          const { coefficients } = curve;
          return Object.defineProperty({ ...curve }, "coefficients", {
            enumerable: true,
            get() {
              ++unrelatedCurveReads;
              return coefficients;
            },
          });
        }),
      };

      const cube = AutoMovieGeometryModel.assemblePart({ id: "cube", root: cubeModel("cube", 0.2).root });
      assert.ok(cube.success);
      const targetCompiled = {
        ...cube.value,
        ports: { ...cube.value.ports, ["__proto__"]: cube.value.ports.side! },
      };

      const play = createPartPlay({
        revision: 1,
        duration: 1,
        motion: trackedMotion,
        targetBody: "rider",
        targetCompiled,
        request: { ports: ["middle", "__proto__"], controls: [] },
        checkClearance: () => ({ success: true, value: { type: "clear", minimumLowerBound: 1, interval: [0, 1], shape: "proxy" } }),
      });

      try {
        const sampled = play.sample(0.5);
        assert.ok(sampled.success);
        assert.equal(Object.getPrototypeOf(sampled.value.ports), Object.prototype);
        assert.deepEqual(Object.keys(sampled.value.ports), ["middle", "__proto__"]);
        assert.deepEqual(sampled.value.ports["__proto__"]!.xyz, [0, 0, -0.1]);
        const world = play.world("rider", 0.5);
        assert.ok(world.success);
        // Zero curves of the 4 unrelated moving bodies were evaluated.
        assert.equal(unrelatedCurveReads, 0);
        // Positive control: rider carried by carrier still receives carrier's moved world X (~0.5 m) and support.
        assert.ok(world.value.frame.xyz[0] > 0.45 && world.value.frame.xyz[0] < 0.55);
        assert.equal(world.value.support, "carrier");

        // Positive control: querying an unrelated body actually reads its curve.
        const other = play.world("b2", 0.5);
        assert.ok(other.success);
        assert.ok(unrelatedCurveReads > 0);
        assert.ok(other.value.frame.xyz[0] > 2.45 && other.value.frame.xyz[0] < 2.55);
      } finally {
        play.close();
      }
    } finally {
      compiler.close();
    }
  });
});

function doorScene(ports: string[], controls: string[]): IAutoMoviePartScene {
  const start = { type: "instant", id: "start" } as const;
  const end = { type: "instant", id: "end" } as const;
  return {
    space: { type: "space", id: "room", places: [] },
    bodies: [{
      id: "door", fixed: true, rig: { type: "reference", target: "part-model", id: "saloon" },
      start: { in: { type: "world" }, place: {
        position: { x: 5, y: 4, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 },
      } },
    }],
    body: "door", seconds: 1, bindings: [], attachments: [], request: { ports, controls },
    statements: [{
      type: "group", id: "move",
      statements: [
        { ...start, at: { type: "second", second: 0 } },
        { ...end, at: { type: "second", second: 1 } },
        { type: "keys", id: "swing", body: "door", pace: { type: "keyed" }, keys: [
          { at: start, values: [{ of: "left", value: 0, rate: 0 }] },
          { at: end, values: [{ of: "left", value: 90, rate: 0 }] },
        ] },
      ],
    }],
  };
}
