import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_motion_key_curve_peak(): void {
  const scalar = Curve.prepare([
    { type: "velocity", time: 0, value: 0, velocity: 1.8631 },
    {
      type: "velocity",
      time: 1,
      value: 2 - 1 / 3 + 0.37 - 0.37 ** 2,
      velocity: 1.6031,
    },
  ]);
  if (!scalar.success) throw new Error(scalar.fix);
  checkPeak("off-grid parabola", scalar.value.peak(0), 2, 2e-12);
  const grid: number = Math.max(
    ...Array.from({ length: 1000 }, (_: unknown, i: number): number =>
      scalar.value.rate(i / 999),
    ),
  );
  assert.ok(grid < 2 - 1e-7, "the sample grid misses the analytic maximum");
  for (const index of [-1, 0.5, 1])
    assert.ok(scalar.value.peak(index) === undefined, "invalid peaks are absent");

  const flat = Curve.prepare([
    { type: "pass", time: 0, value: 3 },
    { type: "stop", time: 1, value: 3 },
  ]);
  const linearKeys: readonly Curve.IVelocityKey[] = [
    { type: "velocity", time: 0, value: 0, velocity: 1 },
    { type: "velocity", time: 1, value: 2, velocity: 3 },
  ];
  const linear = Curve.prepare(linearKeys);
  const down = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 2, value: -4 },
  ]);
  const stop = Curve.prepareVector([
    { type: "stop", time: 0, value: xyz(0, 0) },
    { type: "stop", time: 2, value: xyz(3, 4) },
  ]);
  assert.ok(
    flat.success &&
    flat.value.peak(0) === 0 &&
    linear.success &&
    linear.value.peak(0) === 3 &&
    down.success &&
    down.value.peak(0) === 15 / 4 &&
    stop.success &&
    stop.value.peak(0) === 75 / 16 &&
    stop.value.segments[0]!.speedBound >= 75 / 16 &&
    stop.value.rateBefore(2).x === 0,
    "flat, linear and stop peaks use the closed span",
  );

  for (const factor of [1, 2 ** 600, 2 ** -600]) {
    const peak: number | undefined = vectorPeak(
      xyz(-14 * factor, -14 * factor),
      xyz(-3.5 * factor, -20.5 * factor),
      xyz(-20.5 * factor, -3.5 * factor),
    );
    checkPeak(
      "three stationary roots and an interior global maximum",
      peak === undefined ? undefined : peak / factor,
      15 * Math.SQRT2,
      2 ** -40 * 15 * Math.SQRT2,
    );
  }
  for (const perturbation of [0, 2 ** -30, -(2 ** -30)])
    checkPeak(
      "double stationarity and its split or disappearance",
      vectorPeak(
        xyz(-53 / 4, 9 + perturbation),
        xyz(-57 / 4, 3),
        xyz(-33 / 4, 15),
      ),
      Math.sqrt(4689) / 4,
      2e-11,
    );
  checkPeak(
    "triple stationary root",
    vectorPeak(xyz(1, 0), xyz(3, 0), xyz(3, 0)),
    3,
    0,
  );
  checkPeak(
    "constant vector rate",
    vectorPeak(xyz(3, 4), xyz(3, 4), xyz(3, 4)),
    5,
    0,
  );
  checkPeak(
    "stationarity at the endpoint",
    vectorPeak(xyz(1, 0), xyz(0, 0), xyz(3, 0)),
    3,
    0,
  );

  const tiny = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: Number.MIN_VALUE, value: Number.MIN_VALUE },
  ]);
  const subnormal = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 1, value: 8 * Number.MIN_VALUE },
  ]);
  const anchor: number = 2 ** 53;
  const wide = Curve.prepare([
    { type: "stop", time: anchor, value: 0 },
    { type: "stop", time: anchor + 2, value: 4 },
    { type: "stop", time: anchor + 6, value: 0 },
  ]);
  assert.ok(
    tiny.success &&
    tiny.value.peak(0) === 15 / 8 &&
    subnormal.success &&
    subnormal.value.peak(0) === 15 * Number.MIN_VALUE,
    "positive subnormal spans and peaks survive conversion",
  );
  assert.ok(
    wide.success &&
    wide.value.at(anchor + 2) === 4 &&
    wide.value.at(anchor + 4) === 2 &&
    wide.value.peak(0) === 15 / 4 &&
    wide.value.peak(1) === 15 / 8,
    "large clock placement keeps exact boundaries and interval scales",
  );

  const scalarWithoutPeak = Curve.prepare(linearKeys, { peak: false });
  if (!scalarWithoutPeak.success) throw new Error(scalarWithoutPeak.fix);
  const scalarSample: Curve.ISample<number, number> =
    scalarWithoutPeak.value.sample(0.5);
  assert.ok(
    scalarWithoutPeak.value.peak(0) === undefined &&
    nclose(scalarSample.value, 0.75, 1e-14) &&
    nclose(scalarSample.rate, 2, 1e-14) &&
    nclose(scalarWithoutPeak.value.segments[0]!.speedBound, 3, 1e-14) &&
    scalarWithoutPeak.value.within({ low: 0, high: 2 }).within,
    "declining the scalar estimate keeps the polynomial t + t squared",
  );

  const vectorWithoutPeak = Curve.prepareVector(
    [
      { type: "velocity", time: 0, value: xyz(0, 0), velocity: xyz(1, 3) },
      { type: "velocity", time: 1, value: xyz(2, 2), velocity: xyz(3, 1) },
    ],
    { peak: false },
  );
  if (!vectorWithoutPeak.success) throw new Error(vectorWithoutPeak.fix);
  const vectorSample: Curve.ISample<IAutoMovieVector3, IAutoMovieVector3> =
    vectorWithoutPeak.value.sample(0.5);
  const bound: Curve.IVectorSegment = vectorWithoutPeak.value.segments[0]!;
  assert.ok(
    vectorWithoutPeak.value.peak(0) === undefined &&
    vclose(vectorSample.value, xyz(0.75, 1.25), 1e-14) &&
    vclose(vectorSample.rate, xyz(2, 2), 1e-14) &&
    vclose(bound.box.low, xyz(0, 0), 1e-14) &&
    vclose(bound.box.high, xyz(2, 2), 1e-14) &&
    bound.speedBound >= Math.sqrt(10) &&
    nclose(bound.speedBound, Math.sqrt(10), 1e-14),
    "declining the vector estimate keeps both axis polynomials and their proof",
  );

  const unbounded = Curve.prepareVector(
    [
      { type: "stop", time: 0, value: xyz(0, 0) },
      { type: "stop", time: Number.MIN_VALUE, value: xyz(1, 0) },
    ],
    { peak: false },
  );
  assert.ok(
    !unbounded.success &&
    unbounded.type === "domain" &&
    unbounded.axis === "keys[1].value",
    "declining an estimate still requires a finite speed certificate",
  );
}

function vectorPeak(
  value: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number | undefined {
  const result = Curve.prepareVector([
    { type: "velocity", time: 0, value: xyz(0, 0), velocity: from },
    { type: "velocity", time: 1, value, velocity: to },
  ]);
  if (!result.success) throw new Error(result.fix);
  return result.value.peak(0);
}

function xyz(x: number, y: number): IAutoMovieVector3 {
  return { x, y, z: 0 };
}

function checkPeak(
  name: string,
  peak: number | undefined,
  expected: number,
  tolerance: number,
): void {
  assert.ok(peak !== undefined && Math.abs(peak - expected) <= tolerance, name);
}
