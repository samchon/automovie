import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelProducts,
  IAutoMoviePartImport,
  IAutoMoviePartUse,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingSwing,
  IAutoMovieRigidTransform,
  IAutoMovieSuppliedEntity,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse, rotateVector } from "../rotation/quaternion";
import { cross, dot, subtract } from "../vectors/vector3";
import { importStatedRig } from "./importStatedRig";

const at = (x: number, y: number, z: number): IAutoMovieRigidTransform =>
  ({ position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } });

describe("importStatedRig", (): void => {
  /** What a rig with a hinge, a slide, a ball, a link and a site states, under the names of its part. */
  const known = { hinge: "door", slide: "bolt", ball: "neck", link: "leaf", site: "knob" } as const;
  const names: Parameters<typeof importStatedRig>[1] = {
    coordinate: ({ of, axis }: IAutoMovieRigCoordinate): IAutoMovieRigCoordinate | null =>
      of === "hinge" || of === "slide" ? { of: known[of], ...(axis !== undefined && { axis }) } : null,
    ball: (id) => id === "ball" ? known.ball : null,
    joint: (id) => id === "hinge",
    frame: (id) => id === "link" || id === "site" ? known[id] : null,
    site: (id) => id === "site" ? known.site : null,
    carried: (end) => ({ ...end, from: "carrier" }),
    // One end stands in the declaration before those that are read.
    endIndex: (id) => ["other", "good", "bent", "bare"].indexOf(id),
  };
  /** Every kind of coupling between these names, in one order. */
  const rows = (
    lead: IAutoMovieRigCoordinate, follow: IAutoMovieRigCoordinate, ball: string, a: string, b: string,
  ): readonly IAutoMovieRigCoupling[] => [
    { type: "sum", id: "sum", terms: [{ coordinate: follow, factor: 1 }, { coordinate: lead, factor: -2, times: follow }],
      range: { least: 0, most: 0 }, holds: lead, while: [{ coordinate: lead, range: { least: 0, most: 1 } }] },
    { type: "table", id: "table", leader: lead, follower: follow, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 0.1 }] },
    { type: "rod", id: "rod", leader: lead, follower: follow, crank: 0.1, rod: 0.3 },
    { type: "latch", id: "latch", locked: lead, by: follow, free: { least: 0, most: 1 } },
    { type: "swing", id: "swing", ball, from: { x: 0, y: 1, z: 0 }, follower: follow, rows: [{ angle: 0, follower: 0 }] },
    { type: "loop", id: "loop", a, b, hold: { x: { type: "held", value: 0.1 } } },
  ];
  const end = (id: string, site: string, joint?: string): IAutoMovieModelProducts.IStatedEnd => ({
    id, from: "link", site,
    ...(joint !== undefined && { bend: { type: "toward", joint, direction: { x: 1, y: 0, z: 0 } } as const }),
  });

  test("every kind of coupling and end takes the names of the part and keeps its numbers", (): void => {
    const issues = new ModelIssues();
    const stated = importStatedRig({
      couplings: rows({ of: "hinge", axis: "turn" }, { of: "slide" }, "ball", "link", "site"),
      ends: [end("good", "site"), end("bent", "site", "hinge")],
    }, names, ["entity"], issues);
    assert.deepEqual(stated.couplings.map(({ row }) => row),
      rows({ of: "door", axis: "turn" }, { of: "bolt" }, "neck", "leaf", "knob"));
    assert.deepEqual(stated.couplings.map(({ path }) => path),
      Array.from({ length: 6 }, (_, index) => ["entity", "couplings", index]));
    assert.deepEqual(stated.ends, [end("good", "knob"), end("bent", "knob", "hinge")].map((row) => ({ ...row, from: "carrier" })));
    assert.deepEqual(issues.errors, []);
    assert.deepEqual(importStatedRig({}, names, [], issues), { couplings: [], ends: [] });
  });

  test("a row that names what the rig lacks is told once at its place, and the others stay", (): void => {
    const good = { of: "hinge" } as const;
    const lost = { of: "lost" } as const;
    const faults: readonly (readonly [readonly IAutoMovieRigCoupling[], readonly (readonly [number, ...string[]])[], string])[] = [
      // A leader that is lost touches every row but the swing and the loop.
      [rows(lost, good, "ball", "link", "site"), [[0], [1], [2], [3]], "lost"],
      [rows(good, good, "link", "link", "site"), [[4, "ball"]], "link"],
      [rows(good, good, "ball", "link", "hinge"), [[5]], "hinge"],
    ];
    for (const [read, tail, value] of faults) {
      const issues = new ModelIssues();
      const { couplings } = importStatedRig({ couplings: read }, names, ["entity"], issues);
      assert.deepEqual(issues.errors.map((row) => [row.kind, row.value, ...row.segments]),
        tail.map((place) => ["reference", value, "entity", "couplings", ...place]));
      const left: readonly number[] = tail.map(([index]) => index);
      assert.deepEqual(couplings.map(({ row }) => row.id),
        read.filter((_, index) => !left.includes(index)).map(({ id }) => id));
    }
    const issues = new ModelIssues();
    const { ends } = importStatedRig({
      ends: [end("good", "link"), end("bent", "site", "ball"), end("bare", "site")],
    }, names, ["entity"], issues);
    assert.deepEqual(ends.map(({ id }) => id), ["bare"]);
    assert.deepEqual(issues.errors.map((row) => [row.kind, row.value, ...row.segments]), [
      ["reference", "link", "entity", "ends", 1, "site"],
      ["reference", "ball", "entity", "ends", 2, "bend", "joint"],
    ]);
  });
});

describe("an imported rig in an assembly", (): void => {
  const axes = ["x", "y", "z"] as const;
  type Axis = (typeof axes)[number];
  const mirrored = (point: IAutoMovieVector3, across?: Axis): IAutoMovieVector3 =>
    across === undefined ? point : { ...point, [across]: -point[across] };
  const near = (actual: IAutoMovieVector3, expected: IAutoMovieVector3, what: string): void => {
    for (const axis of axes) assert.ok(nclose(actual[axis], expected[axis], 1e-12), `${what} ${axis}: ${JSON.stringify([actual, expected])}`);
  };
  /**
   * An arm that slides along -Y and then turns about X, and a tray that slides along X. The tray
   * turns the arm by a quarter for each metre.
   */
  const entity: Omit<IAutoMovieSuppliedEntity, "id"> = {
    root: { id: "base", frame: at(0, 0, 0) },
    bodies: [{ link: "arm", parts: [], body: null, shapes: [{
      kind: "box", id: "hand", material: "wood", transform: at(0, 0, 1), halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
    }] }],
    joints: [
      { parent: "base", child: "arm", frame: at(1, 0, 0), motion: { type: "axes", axes: [
        { id: "lift", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: -2, most: 2 }, rest: 0.5 },
        { id: "yaw", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -180, most: 180 }, rest: 0 },
      ] } },
      { parent: "base", child: "tray", frame: at(0, 0, 3), motion: { type: "axes", axes: [
        { id: "pull", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 2 }, rest: 0 },
      ] } },
    ],
    couplings: [{
      type: "table", id: "geared", leader: { of: "tray" }, follower: { of: "arm", axis: "yaw" },
      rows: [{ leader: 0, follower: 0 }, { leader: 2, follower: 180 }],
    }],
    sites: [],
  };
  const imported = (
    own: Omit<IAutoMovieSuppliedEntity, "id">, controls: IAutoMoviePartImport["controls"] = {},
  ): IAutoMoviePartImport => ({
    type: "import", ports: {}, controls,
    source: { type: "supplied-model", id: "rig", source: { type: "rig", entity: own } },
  });
  /** The same part, reflected across an axis, or across it and back. */
  const uses = (part: IAutoMoviePartImport): readonly (readonly [IAutoMoviePartUse, Axis | undefined])[] => [
    [{ part }, undefined],
    ...axes.flatMap((mirror) => [
      [{ part, mirror }, mirror] as const,
      [{ mirror, part: {
        type: "assembly", base: "inner", joins: {}, uses: { inner: { part, mirror } },
        controls: Object.fromEntries(Object.keys(part.controls ?? {}).map((name) => [name, { use: "inner", name }])),
      } }, undefined] as const,
    ]),
  ];

  test("a joint of two axes moves by its controls and its coupling, at rest and in every reflection", (): void => {
    const part = imported(entity, { lift: { joint: "arm", axis: "lift" }, pull: { joint: "tray" } });
    for (const [index, [root, across]] of uses(part).entries()) {
      const made = AutoMovieGeometryModel.assemblePart({ id: "rig", root });
      assert.ok(made.success, JSON.stringify(made));
      const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [], controls: ["lift", "pull"] });
      assert.ok(reader.success);
      for (const [values, lift, pull] of [
        [{}, 0.5, 0], [{ lift: -1, pull: 0.5 }, -1, 0.5], [{ lift: 2, pull: 1.25 }, 2, 1.25], [{}, 0.5, 0],
      ] as const) {
        const posed = reader.value.solids(values);
        assert.ok(posed.success);
        assert.equal(posed.value.length, 1);
        const turn: number = (pull * Math.PI) / 2;
        near(posed.value[0]!.transform.position,
          mirrored({ x: 1, y: -lift - Math.sin(turn), z: Math.cos(turn) }, across), `use ${index} at ${JSON.stringify(values)}`);
      }
    }
  });

  test("an imported rig in a scaled use is the one supplied at that size, with its coupling", (): void => {
    /** The rig above with every length `s` times as great. Its teeth turn the arm by the same angle for the greater way. */
    const sized = (s: number): Omit<IAutoMovieSuppliedEntity, "id"> => ({
      root: { id: "base", frame: at(0, 0, 0) },
      bodies: [{ link: "arm", parts: [], body: null, shapes: [{
        kind: "box", id: "hand", material: "wood", transform: at(0, 0, s), halfExtents: { x: s / 8, y: s / 8, z: s / 8 },
      }] }],
      joints: [
        { parent: "base", child: "arm", frame: at(s, 0, 0), motion: { type: "axes", axes: [
          { id: "lift", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: -2 * s, most: 2 * s }, rest: s / 2 },
          { id: "yaw", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -180, most: 180 }, rest: 0 },
        ] } },
        { parent: "base", child: "tray", frame: at(0, 0, 3 * s), motion: { type: "axes", axes: [
          { id: "pull", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 2 * s }, rest: 0 },
        ] } },
      ],
      couplings: [{
        type: "table", id: "geared", leader: { of: "tray" }, follower: { of: "arm", axis: "yaw" },
        rows: [{ leader: 0, follower: 0 }, { leader: 2 * s, follower: 180 }],
      }, {
        type: "loop", id: "tie", a: "tray", b: "base", hold: { y: { type: "bounded", least: -s / 4, most: s / 4 } },
      }],
      sites: [],
    });
    const controls = { lift: { joint: "arm", axis: "lift" }, pull: { joint: "tray" } } as const;
    const read = (root: IAutoMoviePartUse, s: number) => {
      const made = AutoMovieGeometryModel.assemblePart({ id: "rig", root });
      assert.ok(made.success, JSON.stringify(made));
      const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [], controls: ["lift", "pull"] });
      assert.ok(reader.success);
      const posed = [[-1, 0.5], [2, 1.25]].map(([lift, pull]) => {
        const solids = reader.value.solids({ lift: lift! * s, pull: pull! * s });
        assert.ok(solids.success);
        // A quarter turn for each metre of the rig as it was drawn.
        const turn: number = (pull! * Math.PI) / 2;
        near(solids.value[0]!.transform.position, { x: s, y: -s * (lift! + Math.sin(turn)), z: s * Math.cos(turn) }, `size ${s}`);
        return solids.value;
      });
      return { couplings: made.value.statedRig!.couplings, controls: made.value.controls, links: made.value.linkFrames, posed };
    };
    // Factors of two are exact, so nothing may differ.
    for (const s of [2, 1 / 4]) {
      const scaled = read({ part: imported(sized(1), controls), scale: s }, s);
      assert.equal(scaled.couplings?.length, 2);
      assert.deepEqual(scaled, read({ part: imported(sized(s), controls) }, s));
    }
  });

  test("a control of a joint with two axes has to name one of them", (): void => {
    const made = AutoMovieGeometryModel.assemblePart({ id: "rig", root: { part: imported(entity, {
      none: { joint: "arm" }, wrong: { joint: "arm", axis: "pitch" }, good: { joint: "arm", axis: "yaw" }, lost: { joint: "leg" },
    }) } });
    assert.ok(!made.success && made.value !== null);
    assert.deepEqual(made.errors.map(({ kind, segments, value }) => [kind, value, ...segments.slice(-3)]), [
      ["range", null, "controls", "none", "axis"],
      ["range", "pitch", "controls", "wrong", "axis"],
      ["reference", "leg", "controls", "lost", "joint"],
    ]);
    assert.deepEqual(Object.keys(made.value.controls), ["good"]);
  });

  const nods: readonly IAutoMovieRigCouplingSwing.IRow[] = [{ angle: 0, follower: 0 }, { angle: 60, follower: 0.5 }];
  /** A ball whose swing drives a slide, and a loop between a turned link and a site of the base. */
  const tied: Omit<IAutoMovieSuppliedEntity, "id"> = {
    root: { id: "base", frame: at(0, 0, 0) }, bodies: [],
    joints: [
      { parent: "base", child: "neck", frame: at(0, 2, 0), motion: {
        type: "ball", axis: { x: 0, y: 0.6, z: 0.8 }, side: { x: 1, y: 0, z: 0 },
        x: { range: { least: -60, most: 60 }, rest: 0 }, y: { range: { least: -60, most: 60 }, rest: 0 },
        twist: { range: { least: -60, most: 60 }, rest: 0 },
      } },
      { parent: "base", child: "bolt", frame: at(0, 0, 3), motion: { type: "axes", axes: [
        { id: "pull", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 1 }, rest: 0 },
      ] } },
      // A quarter turn about Z puts the X of this frame on Y and its Y on -X.
      { parent: "base", child: "arm", motion: { type: "axes", axes: [
        { id: "yaw", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 },
      ] }, frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } } },
    ],
    sites: [{ id: "hook", link: "base", affordance: {
      id: "hook", extent: null, frame: { ...identity(), translation: { x: 1.25, y: 0.5, z: -0.75 } },
    } }],
    couplings: [
      { type: "swing", id: "nod", ball: "neck", from: { x: 0.36, y: 0.48, z: 0.8 }, follower: { of: "bolt" },
        rows: nods },
      // The hook lies 0.5 m along the X of the arm, 0.25 m against its Y and 0.75 m against its Z.
      { type: "loop", id: "tie", a: "arm", b: "hook", hold: {
        x: { type: "held", value: 0.5 }, y: { type: "held", value: -0.25 }, z: { type: "held", value: -0.75 },
      } },
    ],
  };
  /** Where one end of a loop lies in the frame of the other, at rest. */
  const between = (made: IAutoMovieGeometryPartCompiled, a: string, b: string): IAutoMovieVector3 => {
    const frameOf = (id: string): IAutoMovieRigidTransform => {
      const link = made.linkFrames[id];
      if (link !== undefined) return { position: link.translation, rotation: link.rotation };
      const site = made.statedRig!.sites!.find((row) => row.id === id)!;
      assert.ok(site.on.type === "link");
      const on = made.linkFrames[site.on.id]!;
      const turned: IAutoMovieVector3 = rotateVector(on.rotation, site.on.frame.position);
      const [p, q] = [on.rotation, site.on.frame.rotation];
      return {
        position: { x: on.translation.x + turned.x, y: on.translation.y + turned.y, z: on.translation.z + turned.z },
        rotation: {
          x: p.w * q.x + p.x * q.w + p.y * q.z - p.z * q.y, y: p.w * q.y - p.x * q.z + p.y * q.w + p.z * q.x,
          z: p.w * q.z + p.x * q.y - p.y * q.x + p.z * q.w, w: p.w * q.w - p.x * q.x - p.y * q.y - p.z * q.z,
        },
      };
    };
    const [one, other] = [frameOf(a), frameOf(b)];
    return rotateVector(inverse(one.rotation), subtract(other.position, one.position));
  };

  test("a loop holds at rest and a swing counts from its ball alike in every reflection", (): void => {
    for (const [index, [root]] of uses(imported(tied)).entries()) {
      const made = AutoMovieGeometryModel.assemblePart({ id: "rig", root });
      assert.ok(made.success, JSON.stringify(made));
      const couplings = made.value.statedRig!.couplings!;
      const loop = couplings.find((row) => row.type === "loop");
      const swing = couplings.find((row) => row.type === "swing");
      assert.ok(loop?.type === "loop" && swing?.type === "swing");
      const held = (axis: Axis): number => {
        const direction = loop.hold[axis];
        assert.ok(direction?.type === "held" && typeof direction.value === "number");
        return direction.value;
      };
      const hold: IAutoMovieVector3 = { x: held("x"), y: held("y"), z: held("z") };
      near(between(made.value, loop.a, loop.b), hold, `loop ${index}`);
      for (const [axis, size] of [["x", 0.5], ["y", 0.25], ["z", 0.75]] as const) assert.equal(Math.abs(hold[axis]), size);

      // The ball keeps its three turns only if this direction keeps its place in the ball's own axes.
      const motion = made.value.joints.find(({ id }) => id === swing.ball)?.motion;
      assert.ok(motion?.type === "ball");
      const { axis, side } = motion;
      near({ x: dot(swing.from, side), y: dot(swing.from, cross(axis, side)), z: dot(swing.from, axis) },
        { x: 0.36, y: 0.48 * 0.8 - 0.8 * 0.6, z: 0.48 * 0.6 + 0.8 * 0.8 }, `swing ${index}`);
      assert.deepEqual(swing.rows, nods);
    }
  });
});
