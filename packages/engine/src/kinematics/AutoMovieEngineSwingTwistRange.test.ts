import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineKinematics,
  AutoMovieEngineSwingTwistRange,
} from "../index";

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const RANGE: IAutoMovieJointConstraint = {
  flexion: { min: -90, max: 90 },
  abduction: { min: -90, max: 90 },
  twist: { min: -180, max: 180 },
  swingTwist: { twist: { min: -15, max: 15 }, reach: 45 },
};
const FRAME = { twist: { sign: -1, neutral: 10 } } as const;
const BONE = "leftUpperArm";

function near(actual: number, expected: number, tolerance = 1e-8): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected}, received ${actual}`,
  );
}

function rotation(swing: number, twist: number): IAutoMovieQuaternion {
  const f = (swing * Math.PI) / 360;
  const t = (twist * Math.PI) / 360;
  // An X swing after a Z twist leaves the swung Z direction independent of twist.
  return {
    x: Math.sin(f) * Math.cos(t),
    y: -Math.sin(f) * Math.sin(t),
    z: Math.cos(f) * Math.sin(t),
    w: Math.cos(f) * Math.cos(t),
  };
}

describe("AutoMovieEngineSwingTwistRange", () => {
  test("reads physical swing and signed clinical twist from fresh outputs", () => {
    const read = AutoMovieEngineSwingTwistRange.prepareRead({
      axes: AXES,
      frame: FRAME,
    });
    const q = rotation(60, 30);
    const a = read(q);
    const b = read({ x: -q.x, y: -q.y, z: -q.z, w: -q.w });
    for (const reading of [a, b]) {
      near(reading.direction.x, 0);
      near(reading.direction.y, -Math.sqrt(3) / 2);
      near(reading.direction.z, 0.5);
      near(reading.swing, 60);
      near(reading.twist, -20);
    }
    a.direction.z = 99;
    near(b.direction.z, 0.5);
    near(read(q).direction.z, 0.5);
    assert.equal(a.direction.z, 99);
    for (const [raw, clinical] of [
      [-169, 179],
      [-170, -180],
      [-171, -179],
    ] as const)
      near(read(rotation(0, raw)).twist, clinical);
    assert.throws(
      () =>
        AutoMovieEngineSwingTwistRange.prepareRead({
          axes: { ...AXES, flexion: { x: 0, y: 0, z: 0 } },
        }),
      /flexion/,
    );
  });

  test("places, reads, and projects physical rotations against a capped circular swing", () => {
    const range = AutoMovieEngineSwingTwistRange.prepare(
      BONE,
      { axes: AXES },
      RANGE,
    );
    const chart = AutoMovieEngineSwingTwistRange.prepareChart(RANGE, range);
    const place = AutoMovieEngineSwingTwistRange.preparePlaced(range);
    const project = AutoMovieEngineSwingTwistRange.prepareProject(RANGE, range);
    const overshoot = AutoMovieEngineSwingTwistRange.prepareOvershoot(
      RANGE,
      range,
    );
    const read = AutoMovieEngineSwingTwistRange.prepareRead(range);
    const inside = rotation(22.5, 10);
    const coordinate = chart(inside);
    near(coordinate.x, 0);
    near(coordinate.y, -0.5);
    near(coordinate.twist, 10);
    assert.equal(project(inside), inside);
    near(overshoot(inside), 0);
    const placed = place({ x: 0, y: -0.5, twist: 10 });
    for (const axis of ["x", "y", "z", "w"] as const)
      near(placed[axis], inside[axis]);
    for (const [twist, edge] of [
      [20, 15],
      [-20, -15],
    ] as const) {
      const twistOnly = rotation(22.5, twist);
      near(overshoot(twistOnly), 5);
      const limitedTwist = read(project(twistOnly));
      near(limitedTwist.swing, 22.5);
      near(limitedTwist.twist, edge);
      const outside = rotation(60, twist);
      near(overshoot(outside), 20);
      const admitted = read(project(outside));
      near(admitted.swing, 45);
      near(admitted.twist, edge);
    }
    const blend = AutoMovieEngineSwingTwistRange.prepareBlend(RANGE, range)(
      rotation(22.5, 10),
      rotation(-22.5, -10),
    );
    for (const [time, expected] of [
      [0, inside],
      [0.5, rotation(0, 0)],
      [1, rotation(-22.5, -10)],
    ] as const) {
      const mixed = blend(time);
      for (const axis of ["x", "y", "z", "w"] as const)
        near(mixed[axis], expected[axis]);
    }
  });

  test("interpolates through the circular seam between table rays", () => {
    const range = AutoMovieEngineSwingTwistRange.prepare(
      BONE,
      { axes: AXES },
      RANGE,
    );
    const table = new Float64Array(range.region.table.length).fill(30);
    table[0] = 60;
    table[1] = 20;
    const radius = AutoMovieEngineSwingTwistRange.prepareRadius({
      ...range,
      region: { ...range.region, table },
    });
    const halfStep = 180 / table.length;
    assert.equal(radius(0), 60);
    near(radius(halfStep), 40);
    near(radius(-halfStep), 45);
  });

  test("reuses the canonical basis and prepares a separate tighter region", () => {
    const constraint = AutoMovieEngineDefaultHumanoidRom[BONE]!;
    const frame = AutoMovieEngineSwingTwistRange.of(BONE)!;
    const canonical = AutoMovieEngineSwingTwistRange.humanoid(
      BONE,
      constraint,
    )!;
    assert.equal(
      AutoMovieEngineSwingTwistRange.fromAxes(BONE, undefined),
      undefined,
    );
    assert.equal(
      AutoMovieEngineSwingTwistRange.prepare(BONE, frame, constraint),
      canonical,
    );
    const constraint60: IAutoMovieJointConstraint = {
      ...constraint,
      swingTwist: { ...constraint.swingTwist!, reach: 60 },
    };
    const narrowed = AutoMovieEngineSwingTwistRange.prepare(
      BONE,
      frame,
      constraint60,
    );
    assert.equal(narrowed.swing, canonical.swing);
    assert.equal(narrowed.region.constraint, constraint60);
    assert.ok(Math.max(...narrowed.region.table) <= 60);
    assert.ok(canonical.region.greatest > 60);
  });
});

describe("prepareJointRomOvershoot", () => {
  const angles = (
    values: Partial<Omit<IAutoMovieJointPose, "bone">>,
  ): IAutoMovieJointPose => ({
    bone: BONE,
    flexion: null,
    abduction: null,
    twist: null,
    ...values,
  });

  test("sums box and immobile-channel distances and accepts their boundaries", () => {
    const score = AutoMovieEngineKinematics.prepareJointRomOvershoot(BONE, {
      flexion: { min: 10, max: 30 },
      abduction: null,
      twist: { min: -5, max: 5 },
    });
    assert.equal(score(angles({})), 0);
    assert.equal(score(angles({ flexion: 10, twist: -5 })), 0);
    assert.equal(score(angles({ flexion: 30, twist: 5 })), 0);
    assert.equal(score(angles({ flexion: -2, abduction: -7, twist: 8 })), 22);
    assert.equal(score(angles({ flexion: 32, abduction: 7, twist: -8 })), 12);
  });

  test("adds cone and box overshoot and uses physical readings when prepared", () => {
    const score = AutoMovieEngineKinematics.prepareJointRomOvershoot(BONE, {
      flexion: { min: -45, max: 45 },
      abduction: { min: -90, max: 90 },
      twist: null,
      swingDeg: 40,
    });
    near(score(angles({ flexion: 60 })), 35);
    near(score(angles({ abduction: 60 })), 20);
    near(score(angles({ flexion: 20 })), 0);
    const range = AutoMovieEngineSwingTwistRange.prepare(
      BONE,
      { axes: AXES, frame: FRAME },
      RANGE,
    );
    const physical = AutoMovieEngineKinematics.prepareJointRomOvershoot(
      BONE,
      RANGE,
      range,
    );
    for (const [flexion, twist, expected] of [
      [20, 10, 0],
      [60, 10, 15],
      [0, 40, 25],
      [60, 40, 40],
      [20, 10, 0],
    ] as const)
      near(physical(angles({ flexion, abduction: 0, twist })), expected);
  });

  test("requires no angle reads for an unconstrained joint", () => {
    const score = AutoMovieEngineKinematics.prepareJointRomOvershoot(
      BONE,
      null,
    );
    const unread = (): never => {
      throw new Error("unneeded channel read");
    };
    const input: IAutoMovieJointPose = { ...angles({}) };
    for (const key of ["flexion", "abduction", "twist"] as const)
      Object.defineProperty(input, key, { get: unread });
    assert.equal(score(input), 0);
  });

  test("emits an inspection mark for each positive ROM overshoot", () => {
    const at = { x: 1, y: 2, z: 3 };
    const mark = AutoMovieEngineKinematics.markAutoMovieRomOvershoot;
    const result = mark([
      { path: "zero", at, overshoot: 0 },
      { path: "bend", at, overshoot: 5 },
      { path: "limit", at, overshoot: Infinity },
    ]);
    assert.deepEqual(
      result.map(({ path }) => path),
      ["bend/rom", "limit/rom"],
    );
    assert.deepEqual(result[0], {
      path: "bend/rom",
      kind: "rom",
      label: "range overshoot",
      color: 0x556b2f,
      shape: { type: "points", points: [1, 2, 3] },
      flagged: true,
      anchor: null,
    });
    assert.throws(
      () => mark([{ path: "bend", at, overshoot: -Number.MIN_VALUE }]),
      /markAutoMovieRomOvershoot/,
    );
  });
});
