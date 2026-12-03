import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanTrajectory,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBalanceCentre } from "./prepareHumanBalanceCentre";
import type { IHumanTrajectoryKnots } from "./IHumanTrajectoryKnots";

/*
 * The trajectory of the hips along a heading that keeps a body's extrapolated
 * centre of mass on a target while its feet move.
 *
 * A step moves the base of support, and the body stays balanced through it when
 * its extrapolated centre of mass, the centre plus its velocity over the
 * inverted pendulum's eigenfrequency `w = sqrt(g / l)` (Hof, Gazendam and Sinke
 * 2005, J Biomech 38:1; `l` 1.34 hip heights), stays inside the base. Asking
 * that point to be on a target `T(t)` is the first-order equation `c' = w (T -
 * c)` for the centre `c`: the centre follows the target the way a low-pass
 * filter follows its input, with the time constant `1 / w`, about a third of a
 * second. The centre therefore trails a foot that steps away and arrives after
 * it lands, which is what a stepping body does.
 *
 * `solve` integrates that equation on a time grid, exactly for a target held
 * over each step, and at every knot finds the hips' place at which the solved
 * posture's whole-body centre of mass (the engine's segmental model through
 * prepareHumanBalanceCentre) stands on the filtered centre. The law
 * reads the trajectory back by a cubic through the knots.
 */

/*
 * Seconds between two knots of the trajectory, half a film frame.
 */
const HUMAN_TRAJECTORY_STEP: number = 1 / 48;

/*
 * Corrections of the hips' place per knot.
 */
const HUMAN_TRAJECTORY_CORRECTIONS: number = 2;

/*
 * Solve a trajectory.
 * Parameter props: The posture builder, the target and the span.
 * Parameter last: Last observable second on the same clock; defaults to the
 * original span end. The solve retains all predecessor knots and both
 * neighbours required by the last cubic. Reads after this instant return
 * its value.
 * Returns: The hips' place along the heading at a second, clamped to the
 * span; a span of no length holds its one solved place.
 */
export function prepareHumanTrajectory(
  props: IAutoMovieMotionHumanTrajectory.IProps,
  last: number = props.end,
): (t: number) => number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(props.yaw),
    { x: 0, y: 0, z: 1 },
  );
  const start: number = props.start;
  const { knots, count, dt }: IHumanTrajectoryKnots = ((): IHumanTrajectoryKnots => {
    const mass: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
      prepareHumanBalanceCentre(props.body);
    const centre: (t: number, along: number) => number = (
      t: number,
      along: number,
    ): number =>
      AutoMovieEngineVector3.dot(mass(props.posture(t, along)), forward);
    const omega: number =
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
        AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
          props.body.measure.hipHeight,
        ),
      );
    const count: number = Math.max(
      1,
      Math.ceil((props.end - props.start) / HUMAN_TRAJECTORY_STEP),
    );
    const dt: number = (props.end - props.start) / count;
    const decay: number = Math.exp(-omega * dt);
    const knots: number[] = [props.startPosition];
    let c: number = centre(props.start, props.startPosition);
    // Preserve the full grid spacing and every predecessor in the
    // recurrence. The cubic on interval i reads through knot i+2.
    const end: number =
      dt === 0
        ? count
        : Math.min(count, Math.max(0, Math.floor((last - start) / dt)) + 2);
    for (let i: number = 1; i <= end; i++) {
      const t: number = props.start + i * dt;
      const target: number = props.target(t - dt / 2);
      const next: number = target + (c - target) * decay;
      let along: number = knots[i - 1]! + (next - c);
      for (let k: number = 0; k < HUMAN_TRAJECTORY_CORRECTIONS; k++)
        along -= centre(t, along) - next;
      knots.push(along);
      c = next;
    }
    return { knots, count, dt };
  })();
  const cut: number | undefined = last >= props.end ? undefined : last;
  const place: (t: number) => number = interpolate(knots, count, dt, start, cut);
  return cut === undefined
    ? place
    : (t: number): number => place(Math.min(t, cut));
}

/*
 * The trajectory's cubic through its solved knots, bound outside the construction
 * scope so no posture, FK or ROM state is reachable from it: the knot
 * interval clamped to the span, prepared Catmull-Rom slopes through the last
 * observable interval, and the cubic Hermite basis. A span of no length has
 * one place, held at every second.
 * Parameter knots: The hips' place at each knot, metres along the heading.
 * Parameter count: The intervals between the knots.
 * Parameter dt: The knots' spacing, seconds.
 * Parameter start: The span's first second.
 * Parameter cut: The last observable second if the span is clipped.
 * Returns: The place at a second.
 */
function interpolate(
  knots: readonly number[],
  count: number,
  dt: number,
  start: number,
  cut: number | undefined,
): (t: number) => number {
  if (dt === 0) {
    const held: number = knots[count]!;
    return (): number => held;
  }
  const lastInterval: number =
    cut === undefined
      ? count - 1
      : Math.min(count - 1, Math.max(0, Math.floor((cut - start) / dt)));
  const slopes: readonly number[] = Array.from(
    { length: lastInterval + 2 },
    (_: unknown, i: number): number =>
      (knots[Math.min(count, i + 1)]! - knots[Math.max(0, i - 1)]!) / 2,
  );
  return (t: number): number => {
    const x: number = Math.min(count, Math.max(0, (t - start) / dt));
    const i: number = Math.min(count - 1, Math.floor(x));
    const s: number = x - i;
    const a: number = knots[i]!;
    const b: number = knots[i + 1]!;
    const ma: number = slopes[i]!;
    const mb: number = slopes[i + 1]!;
    return (
      (2 * s * s * s - 3 * s * s + 1) * a +
      (s * s * s - 2 * s * s + s) * ma +
      (-2 * s * s * s + 3 * s * s) * b +
      (s * s * s - s * s) * mb
    );
  };
}
