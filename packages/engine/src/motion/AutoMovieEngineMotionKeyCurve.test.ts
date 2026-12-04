import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineMotionKeyCurve as Curve,
  type IAutoMovieEngineRefusal,
} from "../index";

describe("AutoMovieEngineMotionKeyCurve.prepare", () => {
  test("reads authored keys in any order and holds the ends with zero outside rate", () => {
    const curve = accept(Curve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 2, value: 10 },
    ]));
    for (const [time, value, rate] of [
      [4, 10, 0], [0.5, 265 / 256, 675 / 128], [2, 10, 0],
      [1, 5, 75 / 8], [-1, 0, 0], [0, 0, 0],
    ] as const) {
      const sample = curve.sample(time);
      close(sample.value, value);
      close(sample.rate, rate);
    }
    assert.equal(curve.rateBefore(2), 0);
  });

  test("keeps independent incoming and outgoing rates on a velocity key", () => {
    const curve = accept(Curve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 3, after: 1 },
      { type: "stop", time: 2, value: 2 },
    ]));
    assert.deepEqual(curve.sample(1), { value: 1, rate: 1 });
    assert.equal(curve.rateBefore(1), 3);
    close(curve.at(0.5), 1 / 8);
    close(curve.at(1.5), 13 / 8);
    const smooth = accept(Curve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 3 },
      { type: "stop", time: 2, value: 4 },
    ]));
    assert.equal(smooth.rate(1), 3);
    close(smooth.at(1.5), 23 / 8);
  });

  test("limits pass tangents on monotone spans and leaves repeated values flat", () => {
    const monotone = accept(Curve.prepare(passKeys([0, 0.1, 1])));
    close(monotone.at(0.5), 1 / 80);
    for (const time of [0.25, 0.75, 1.25, 1.75])
      assert.ok(monotone.rate(time) >= 0, `rate at ${time}`);
    const flat = accept(Curve.prepare(passKeys([0, 1, 1, 1, 2])));
    assert.deepEqual([2.5, 1.5, 2].map(flat.sample), [
      { value: 1, rate: 0 }, { value: 1, rate: 0 }, { value: 1, rate: 0 },
    ]);
  });

  test("unwraps the short angular arc and uses a positive half-turn tie", () => {
    const crossing = accept(Curve.prepare(passKeys([170, -170]), { angle: true }));
    close(crossing.at(0.5), 180);
    const keys: readonly Curve.IKey[] = [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 1, value: -180 },
      { type: "stop", time: 2, value: 720 },
    ];
    const wrapped = accept(Curve.prepare(keys, { angle: true }));
    assert.deepEqual([wrapped.at(1), wrapped.at(2), accept(Curve.prepare(keys)).at(2)],
      [180, 360, 720]);
  });

  test("identifies the first unusable key clock", () => {
    const first = { type: "pass", time: 1, value: 0 } as const;
    for (const [keys, axis] of [
      [[], "keys.length"],
      [[first, { ...first, value: 1 }], "keys[1].time"],
      [[first, { ...first, time: 0 }], "keys[1].time"],
    ] as const) {
      const result = Curve.prepare(keys);
      assert.ok(!result.success);
      assert.equal(result.type, "times");
      assert.equal(result.axis, axis);
    }
  });

  test("reports a feasible tangent interval and requires zero across opposing slopes", () => {
    const first = { type: "stop", time: 0, value: 0 } as const;
    const middle = { type: "velocity", time: 1, value: 1, velocity: 2 } as const;
    const last = { type: "stop", time: 2, value: 0 } as const;
    for (const [keys, maximum] of [
      [[first, { ...middle, velocity: 4 }], 3],
      [[first, middle, last], 0],
    ] as const) {
      const result = Curve.prepare(keys);
      assert.ok(!result.success);
      assert.equal(result.type, "velocity");
      assert.equal(result.axis, "keys[1].velocity");
      assert.equal(result.value, keys[1].velocity);
      assert.equal(result.feasible?.minimum, 0);
      assert.equal(result.feasible?.maximum, maximum);
    }
    const cut = accept(Curve.prepare([first, { ...middle, after: -1 }, last]));
    assert.equal(cut.rateBefore(1), 2);
    assert.equal(cut.rate(1), -1);
  });

  test("accepts the exact tangent boundary and rejects the adjacent impossible double", () => {
    const prepare = (outgoing: number, incoming: number) => Curve.prepare([
      { type: "velocity", time: 0, value: 0, velocity: -999, after: outgoing },
      { type: "velocity", time: 1, value: 1, velocity: incoming, after: -999 },
    ]);
    const boundary = accept(prepare(1, 4));
    assert.equal(boundary.rate(0), 1);
    assert.equal(boundary.rateBefore(1), 4);
    const repairable = prepare(0, 4);
    assert.ok(!repairable.success);
    assert.equal(repairable.axis, "keys[0].after");
    assert.equal(repairable.feasible?.minimum, 1);
    assert.equal(repairable.feasible?.maximum, 1);
    const impossible = prepare(1, 4 + 2 ** -50);
    assert.ok(!impossible.success);
    assert.equal(impossible.feasible, null);
  });

  test("refines a conservative position bound independently of the speed bound", () => {
    const curve = accept(Curve.prepare([
      { type: "velocity", time: 0, value: 0, velocity: 4 },
      { type: "velocity", time: 1, value: 1, velocity: 1 },
    ]));
    const segment = curve.segments[0]!;
    assert.equal(segment.range.low, 0);
    assert.ok(segment.range.high >= 4 / 3);
    assert.ok(segment.speedBound >= 4);
    assert.equal(curve.rate(0), 4);
    assert.equal(curve.rateBefore(1), 1);
    // The endpoint tangents give p(t) = 4t - 6t² + 3t³.
    close(curve.at(0.25), 43 / 64);
    close(curve.rate(0.25), 25 / 16);
    const proof = curve.within({ low: 0, high: 1 });
    assert.equal(proof.within, true);
    assert.deepEqual(proof.segments, [true]);
    const held = accept(Curve.prepare([{ type: "stop", time: 0, value: 1 }]));
    assert.equal(held.within({ low: 1, high: 1 }).within, true);
    assert.equal(held.within({ low: 0, high: 0.5 }).within, false);
    assert.equal(held.within({ low: 2, high: 1 }).within, false);
  });

  test("returns an off-grid analytic peak and refuses invalid peak indices", () => {
    // The prescribed rate is 2 - (t - 0.37)^2. Its integral sets the end key.
    const curve = accept(Curve.prepare([
      { type: "velocity", time: 0, value: 0, velocity: 1.8631 },
      { type: "velocity", time: 1, value: 2 - 1 / 3 + 0.37 - 0.37 ** 2, velocity: 1.6031 },
    ]));
    close(curve.peak(0), 2, 2e-12);
    for (const index of [-1, 0.5, 1]) assert.equal(curve.peak(index), undefined);
    assert.equal(accept(Curve.prepare(passKeys([3, 3]))).peak(0), 0);
    assert.equal(accept(Curve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 2, value: -4 },
    ])).peak(0), 15 / 4);
  });

  test("retains subnormal peaks and the exact keys of a large clock", () => {
    const tiny = Number.MIN_VALUE;
    for (const [end, value, peak] of [[tiny, tiny, 15 / 8], [1, 8 * tiny, 15 * tiny]] as const) {
      const curve = accept(Curve.prepare([
        { type: "stop", time: 0, value: 0 },
        { type: "stop", time: end, value },
      ]));
      assert.equal(curve.peak(0), peak);
    }
    const anchor = 2 ** 53;
    const wide = accept(Curve.prepare([
      { type: "stop", time: anchor, value: 0 },
      { type: "stop", time: anchor + 2, value: 4 },
      { type: "stop", time: anchor + 6, value: 0 },
    ]));
    assert.deepEqual([wide.at(anchor + 2), wide.at(anchor + 4)], [4, 2]);
    assert.deepEqual([wide.peak(0), wide.peak(1)], [15 / 4, 15 / 8]);
  });

  test("can omit only the peak estimate from a scalar span", () => {
    const keys: readonly Curve.IKey[] = [
      { type: "velocity", time: 0, value: 0, velocity: 1 },
      { type: "velocity", time: 1, value: 2, velocity: 3 },
    ];
    const curve = accept(Curve.prepare(keys, { peak: false }));
    assert.equal(accept(Curve.prepare(keys)).peak(0), 3);
    assert.equal(curve.peak(0), undefined);
    // The authored values and tangents describe t + t².
    const { value, rate } = curve.sample(0.5);
    close(value, 0.75, 1e-14);
    close(rate, 2, 1e-14);
    close(curve.segments[0]!.speedBound, 3, 1e-14);
    assert.equal(curve.within({ low: 0, high: 2 }).within, true);
  });
});

describe("AutoMovieEngineMotionKeyCurve.prepareVector", () => {
  test("moves along the stop-to-stop quintic and publishes a box and speed bounds", () => {
    const curve = accept(Curve.prepareVector([
      { type: "stop", time: 3, value: xyz(-2, 3, 2) },
      { type: "stop", time: 5, value: xyz(1, -1, 14) },
    ]));
    const { box, speedBound } = curve.segments[0]!;
    assert.deepEqual(box, { low: xyz(-2, -1, 2), high: xyz(1, 3, 14) });
    assert.equal(speedBound, 65 / 2);
    assert.equal(curve.peak(0), 195 / 16);
    // One quarter through a minimum-jerk span has traveled 53/512 of its chord.
    const fraction = 53 / 512;
    assert.deepEqual(curve.at(3.5), xyz(-2 + 3 * fraction, 3 - 4 * fraction, 2 + 12 * fraction));
    assert.deepEqual(curve.rateBefore(5), xyz(0, 0));
  });

  test("rounds a constant-speed certificate outward", () => {
    const rate = xyz(1, 1, 1);
    const curve = accept(Curve.prepareVector([
      { type: "velocity", time: 0, value: xyz(0, 0), velocity: rate },
      { type: "velocity", time: 1, value: rate, velocity: rate },
    ]));
    // This binary64 value is the first represented value above sqrt(3).
    assert.ok(curve.segments[0]!.speedBound >= 7800463371553963 / 2 ** 52);
  });

  test("finds peak speed across stationary roots and extreme axis scales", () => {
    for (const factor of [1, 2 ** 600, 2 ** -600]) {
      const peak = vectorPeak(
        xyz(-14 * factor, -14 * factor),
        xyz(-3.5 * factor, -20.5 * factor),
        xyz(-20.5 * factor, -3.5 * factor),
      );
      close(peak / factor, 15 * Math.SQRT2, 2 ** -40 * 15 * Math.SQRT2);
    }
    for (const perturbation of [0, 2 ** -30, -(2 ** -30)])
      close(vectorPeak(xyz(-53 / 4, 9 + perturbation), xyz(-57 / 4, 3), xyz(-33 / 4, 15)),
        Math.sqrt(4689) / 4, 2e-11);
    for (const [value, from, to, expected] of [
      [xyz(1, 0), xyz(3, 0), xyz(3, 0), 3],
      [xyz(3, 4), xyz(3, 4), xyz(3, 4), 5],
      [xyz(1, 0), xyz(0, 0), xyz(3, 0), 3],
    ] as const)
      assert.equal(vectorPeak(value, from, to), expected);
  });

  test("keeps axis samples and certificates when peak estimation is disabled", () => {
    const curve = accept(Curve.prepareVector([
      { type: "velocity", time: 0, value: xyz(0, 0), velocity: xyz(1, 3) },
      { type: "velocity", time: 1, value: xyz(2, 2), velocity: xyz(3, 1) },
    ], { peak: false }));
    assert.equal(curve.peak(0), undefined);
    const { value, rate } = curve.sample(0.5);
    assertVector(value, xyz(0.75, 1.25), 1e-14);
    assertVector(rate, xyz(2, 2), 1e-14);
    const { box, speedBound } = curve.segments[0]!;
    assert.deepEqual(box, { low: xyz(0, 0), high: xyz(2, 2) });
    assert.ok(speedBound >= Math.sqrt(10));
    close(speedBound, Math.sqrt(10), 1e-14);
  });

  test("refuses an unrepresentable certificate and a nonzero tangent on a flat axis", () => {
    const overflow = Curve.prepareVector([
      { type: "stop", time: 0, value: xyz(0, 0) },
      { type: "stop", time: Number.MIN_VALUE, value: xyz(1, 0) },
    ], { peak: false });
    assert.ok(!overflow.success);
    assert.equal(overflow.type, "domain");
    assert.equal(overflow.axis, "keys[1].value");
    const flat = Curve.prepareVector([
      { type: "velocity", time: 1, value: xyz(0, 0), velocity: xyz(1, 3) },
      { type: "stop", time: 2, value: xyz(1, 0, 1) },
    ]);
    assert.ok(!flat.success);
    assert.equal(flat.type, "velocity");
    assert.equal(flat.axis, "keys[0].velocity.y");
    assert.equal(flat.value, 3);
    assert.equal(flat.feasible?.minimum, 0);
    assert.equal(flat.feasible?.maximum, 0);
  });
});

describe("AutoMovieEngineMotionKeyCurve.prepareRotation", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 } satisfies IAutoMovieQuaternion;
  const quarterX = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
  const quarterY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const afterX = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };

  test("turns stop keys along the short arc with parent-frame rates and a peak", () => {
    for (const [from, to, expected] of [
      [identity, quarterY, xyz(0, 15 * Math.PI / 16)],
      [identity, { x: 0, y: 200 / 10001, z: 0, w: 9999 / 10001 }, xyz(0, 0.075)],
      [identity, { x: 0, y: -1, z: 0, w: 0 }, xyz(0, -15 * Math.PI / 8)],
      [identity, { ...identity, w: -1 }, xyz(0, 0)],
      [quarterX, afterX, xyz(0, 0, 15 * Math.PI / 16)],
    ] as const) {
      const curve = rotation("stop", from, to);
      const speed = Math.hypot(expected.x, expected.y, expected.z);
      assertVector(curve.rate(0.5), expected);
      close(curve.peak(0), speed, 2e-12);
      assert.ok(curve.segments[0]!.speedBound! + 2e-12 >= speed);
      assertVector(curve.rate(0), xyz(0, 0));
      assertVector(curve.rateBefore(1), xyz(0, 0));
    }
    const pose = rotation("stop", identity, quarterY).at(0.5);
    assertQuaternion(pose, { x: 0, y: Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) });
  });

  test("places two pass keys on a smoothstep in the parent's rotation frame", () => {
    const curve = rotation("pass", quarterX, afterX, 4);
    const peak = 3 * Math.PI / 16;
    for (const [u, share, rate] of [
      [0, 0, 0], [1 / 4, 5 / 32, 9 * Math.PI / 64],
      [1 / 2, 1 / 2, peak], [1, 1, 0],
    ] as const) {
      const c = Math.cos(Math.PI / 4 * share) * Math.SQRT1_2;
      const s = Math.sin(Math.PI / 4 * share) * Math.SQRT1_2;
      assertQuaternion(curve.at(4 * u), { x: c, y: s, z: s, w: c });
      assertVector(curve.rate(4 * u), xyz(0, 0, rate));
    }
    close(curve.peak(0), peak, 2e-14);
    assert.ok(curve.segments[0]!.speedBound! >= peak);
    assertVector(curve.rateBefore(4), xyz(0, 0));
  });

  test("preserves signed short chords and exact half-turns for pass keys", () => {
    for (const [angle, sign] of [[0.02, -1], [Math.PI - 2 ** -35, -1], [-Math.PI, 1]] as const) {
      const curve = rotation("pass", identity, {
        x: 0, y: sign * Math.sin(angle / 2), z: 0,
        w: angle === -Math.PI ? 0 : sign * Math.cos(angle / 2),
      });
      const halfAngle = 5 * angle / 64;
      assertQuaternion(curve.at(0.25), { x: 0, y: Math.sin(halfAngle), z: 0, w: Math.cos(halfAngle) });
      assertVector(curve.rate(0.5), xyz(0, 1.5 * angle));
      close(curve.peak(0), 1.5 * Math.abs(angle), 2e-14);
      assert.ok(curve.segments[0]!.speedBound! >= 1.5 * Math.abs(angle));
    }
    const held = rotation("pass", identity, { ...identity, w: -1 });
    assertVector(held.rate(0.5), xyz(0, 0));
    assert.equal(held.peak(0), 0);
    assert.equal(held.segments[0]!.speedBound, 0);
  });

  test("reads orientation when a subnormal span makes its rate unrepresentable", () => {
    const seconds = 8 * Number.MIN_VALUE;
    const tiny = rotation("pass", identity, { ...identity, x: Number.MIN_VALUE }, seconds);
    assert.equal(tiny.rate(seconds / 2)?.x, 3 / 8);
    assert.equal(tiny.peak(0), 3 / 8);
    assert.equal(tiny.segments[0]!.speedBound, 3 / 8);
    for (const type of ["stop", "pass"] as const) {
      const curve = rotation(type, identity, quarterX, seconds);
      const middle = curve.at(seconds / 2);
      close(middle.x, Math.sin(Math.PI / 8), 2e-14);
      assert.equal(curve.rate(seconds / 2), undefined);
      assert.equal(curve.peak(0), undefined);
      assert.equal(curve.segments[0]!.speedBound, undefined);
      assertVector(curve.rate(0), xyz(0, 0));
      assertVector(curve.rateBefore(seconds), xyz(0, 0));
    }
  });

  test("withholds rotation rates and bounds across a chart discontinuity", () => {
    const from = -135 * Math.PI / 360;
    const curve = accept(Curve.prepareRotation([
      { type: "stop", time: -1, value: { x: 0, y: 0, z: Math.sin(from), w: Math.cos(from) } },
      { type: "pass", time: 0, value: identity },
      { type: "stop", time: 1, value: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } },
    ]));
    const angle = ({ z, w }: IAutoMovieQuaternion): number => 2 * Math.atan2(z, w);
    // The two branches on either side of the cut are 22.5 degrees apart.
    close(angle(curve.at(0.50000001)) - angle(curve.at(0.49999999)), -Math.PI / 8, 2e-6);
    assert.equal(curve.rate(0.5), undefined);
    assert.equal(curve.rateBefore(1), undefined);
    assertVector(curve.rate(1), xyz(0, 0));
    assert.equal(curve.peak(1), undefined);
    assert.equal(curve.segments[1]!.speedBound, undefined);

    // The exact dot is -2^-55, even though the floating-point chart test ties.
    const tie = rotation("pass", afterX, { x: 0.5 - 2 ** -54, y: 0.5, z: -0.5, w: -0.5 });
    const { x, y, z, w } = tie.at(0.5);
    close(Math.hypot(x, y, z, w), 1, 2e-14);
    assert.equal(tie.rate(0.5), undefined);
    assert.equal(tie.peak(0), undefined);
    assert.equal(tie.segments[0]!.speedBound, undefined);
  });

  test("refuses general cubic weights that overflow", () => {
    const result = Curve.prepareRotation([
      { type: "pass", time: 0, value: identity },
      { type: "pass", time: Number.MIN_VALUE, value: quarterX },
      { type: "pass", time: 1, value: afterX },
    ]);
    assert.ok(!result.success);
    assert.equal(result.type, "domain");
    assert.equal(result.axis, "keys[2].value");
  });
});

function rotation(
  type: "stop" | "pass",
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
  seconds = 1,
): Curve.IPreparedRotation {
  return accept(Curve.prepareRotation([
    { type, time: 0, value: from },
    { type, time: seconds, value: to },
  ]));
}

function assertVector(
  value: IAutoMovieVector3 | undefined,
  expected: IAutoMovieVector3,
  tolerance = 2e-12,
): void {
  assert.ok(value !== undefined);
  close(value.x, expected.x, tolerance);
  close(value.y, expected.y, tolerance);
  close(value.z, expected.z, tolerance);
}

function assertQuaternion(value: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  assert.ok(Math.hypot(value.x - expected.x, value.y - expected.y, value.z - expected.z, value.w - expected.w) <= 2e-14);
}

function passKeys(values: readonly number[]): Curve.IKey[] {
  return values.map((value, time): Curve.IKey => ({ type: "pass", time, value }));
}

function accept<T>(
  result: IAutoMovieMotionPreparationSuccess<T> | IAutoMovieEngineRefusal,
): T {
  assert.ok(result.success);
  return result.value;
}

function close(actual: number | undefined, expected: number, tolerance = 1e-12): void {
  assert.ok(actual !== undefined && Math.abs(actual - expected) <= tolerance,
    `expected ${actual} within ${tolerance} of ${expected}`);
}

function xyz(x: number, y: number, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function vectorPeak(value: IAutoMovieVector3, from: IAutoMovieVector3, to: IAutoMovieVector3): number {
  const curve = accept(Curve.prepareVector([
    { type: "velocity", time: 0, value: xyz(0, 0), velocity: from },
    { type: "velocity", time: 1, value, velocity: to },
  ]));
  const peak = curve.peak(0);
  assert.ok(peak !== undefined);
  return peak;
}
