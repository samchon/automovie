import { AutoMovieCoreRomTolerance } from "@automovie/core";

import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../human-arm-trajectory-model/prepareInner";
import { humanArmSwingRadius } from "../kinematics/humanArmSwingRadius";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import { prepareHumanArmBoundedCoordinates } from "./prepareHumanArmBoundedCoordinates";

/**
 * A knotted iterate's rates projected onto the ranges its positions keep: a
 * knot whose bounded coordinate lies on its bound (within the joint's
 * resolution, `AutoMovieCoreRomTolerance`) is still on it, its velocity zero (any motion
 * would leave the range on one side of the knot) and its acceleration's outward
 * part dropped, so the quintics on both sides (`prepareReadHumanArmKnots`) meet
 * the bound tangentially. Both intervals' Bernstein control points are inside
 * the native boxes and the swing disc (each segment is a convex combination of
 * its controls). Scaling one knot's shared rates keeps the joins C².
 * Parameter c: The knots' context.
 * Parameter storage: Use owned storage only for freshly allocated, unaliased
 * rate rows that the caller relinquishes to the projection.
 * Returns: The reader of the projected rates at each arm's knot coordinates.
 */
export function prepareHumanArmTrajectoryRateProjection(
  c: RangeContext,
  storage: "copy" | "owned" = "copy",
): (
  x: readonly (readonly (readonly number[])[])[],
  rates: IHumanArmTrajectoryKnotRates,
) => IHumanArmTrajectoryKnotRates {
  const inner: (k: number) => boolean = humanArmTrajectoryModelPrepareInner(c);
  const knots: IKnot[] = [];
  for (let k: number = 1; k < c.n; ++k)
    if (inner(k))
      knots.push({
        k,
        spans:
          k + 1 < c.n
            ? [c.times[k - 1]! - c.times[k]!, c.times[k + 1]! - c.times[k]!]
            : [c.times[k - 1]! - c.times[k]!],
      });
  const arms: IArmRange[] = c.free.map(
    (free: readonly number[], a: number): IArmRange => ({
      bounded: prepareHumanArmBoundedCoordinates(c, a, free),
      radius:
        c.bounds[a]![0] !== null || c.bounds[a]![1] !== null
          ? undefined
          : humanArmSwingRadius(c, a),
    }),
  );
  return (
    x: readonly (readonly (readonly number[])[])[],
    rates: IHumanArmTrajectoryKnotRates,
  ): IHumanArmTrajectoryKnotRates => {
    const velocities: number[][][] = storage === "owned"
      ? rates.velocities
      : rates.velocities.map((arm: number[][]): number[][] =>
          arm.map((v: number[]): number[] => [...v]),
        );
    const accelerations: number[][][] = storage === "owned"
      ? rates.accelerations
      : rates.accelerations.map((arm: number[][]): number[][] =>
          arm.map((v: number[]): number[] => [...v]),
        );
    for (const { k, spans } of knots)
    arms.forEach(({ bounded, radius }: IArmRange, a: number): void => {
      const p: readonly number[] = x[a]![k]!;
      const v: number[] = velocities[a]![k]!;
      const acc: number[] = accelerations[a]![k]!;
      // In an interval with the same configuration at both ends the
      // minimum-jerk motion is a hold. Carrying the approach's spline
      // derivatives into it makes a stationary wrist drift off its site.
      const rows: readonly (readonly number[])[] = x[a]!;
      function held(other: readonly number[] | undefined): boolean {
        return other !== undefined && p.every(
          (value: number, i: number): boolean => value === other[i],
        );
      }
      if (held(rows[k - 1]) || held(rows[k + 1])) {
        v.fill(0);
        acc.fill(0);
        return;
      }
      for (const { d, low, high } of bounded) {
        const q: number = p[d]!;
        // The inward sense: up from the lower bound, down from the upper.
        const inward: number =
          q <= low + AutoMovieCoreRomTolerance ? 1 : q >= high - AutoMovieCoreRomTolerance ? -1 : 0;
        // Either sense of motion leaves the range on one side of the knot:
        // the knot is still there, turning back inward at most.
        if (inward !== 0) v[d] = 0;
        if (inward * acc[d]! < 0) acc[d] = 0;
        let scale: number = 1;
        for (const span of spans)
          for (const delta of controls(span, v[d]!, acc[d]!))
            if (delta !== 0)
              scale = Math.min(
                scale,
                Math.max(0, ((delta < 0 ? low : high) - q) / delta),
              );
        v[d] = v[d]! * scale;
        acc[d] = acc[d]! * scale;
      }
      if (radius === undefined) return;
      let scale: number = 1;
      for (const span of spans) {
        const dx: [number, number] = controls(span, v[0]!, acc[0]!);
        const dy: [number, number] = controls(span, v[1]!, acc[1]!);
        for (const i of [0, 1])
          scale = Math.min(scale, disc(p[0]!, p[1]!, dx[i]!, dy[i]!, radius));
      }
      v[0] = v[0]! * scale;
      v[1] = v[1]! * scale;
      acc[0] = acc[0]! * scale;
      acc[1] = acc[1]! * scale;
    });
    return { velocities, accelerations };
  };
}

/**
 * An inner knot and the signed spans to its neighbours.
 */
interface IKnot {
  k: number;
  spans: readonly number[];
}

/**
 * An arm's bounded free coordinates, and the disc its swing keeps; none where
 * a coordinate of the swing has a box.
 */
interface IArmRange {
  bounded: ReturnType<typeof prepareHumanArmBoundedCoordinates>;
  radius: number | undefined;
}

/**
 * Physical ranges and the clock shared by the adjacent quintics.
 */
type RangeContext = Pick<
  IHumanArmTrajectoryModelContext,
  "times" | "n" | "open" | "free" | "bounds" | "rest" | "back"
>;

/**
 * Two endpoint-relative Bernstein controls of a quintic of signed span `h`.
 */
function controls(h: number, v: number, a: number): [number, number] {
  const first: number = (h * v) / 5;
  return [first, 2 * first + (h * h * a) / 20];
}

/**
 * The largest unit step along a control's displacement that stays in the disc.
 */
function disc(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
): number {
  if (Math.hypot(x + dx, y + dy) <= radius) return 1;
  const square: number = dx * dx + dy * dy;
  if (square === 0) return 0;
  const dot: number = x * dx + y * dy;
  const room: number = Math.max(0, radius * radius - x * x - y * y);
  const root: number = Math.sqrt(dot * dot + square * room);
  // The conjugate form avoids cancelling the two positive terms near a bound.
  return dot > 0 ? room / (dot + root) : (root - dot) / square;
}
