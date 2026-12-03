import {
  AutoMovieEngineFilmTolerance,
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
  return prepareHumanTrajectorySolver(props.body, props.yaw).prepare(
    {
      ...props,
      posture: (t: number) =>
        (along: number): IAutoMovieMotionHumanPosture => props.posture(t, along),
    },
    last,
  );
}

/* Bind the body's mass and heading once for its trajectory stages. */
export function prepareHumanTrajectorySolver(
  body: IAutoMovieMotionHumanTrajectory.IProps["body"],
  yaw: number,
  mass: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHumanBalanceCentre(body),
): IHumanTrajectorySolver {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
    { x: 0, y: 0, z: 1 },
  );
  const omega: number =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
  function prepareCentre(
    props: IHumanTrajectorySpan,
    t: number,
  ): (along: number) => number {
    const posture: ReturnType<IHumanTrajectorySpan["posture"]> = props.posture(t);
    return (along: number): number =>
      AutoMovieEngineVector3.dot(mass(posture(along)), forward);
  }

  function fit(
    centre: (along: number) => number,
    along: number,
    centreTarget: number,
  ): number {
    for (let k: number = 0; k < HUMAN_TRAJECTORY_CORRECTIONS; k++)
      along -= centre(along) - centreTarget;
    return along;
  }

  function grid(props: IHumanTrajectorySpan): IHumanTrajectoryGrid {
    const count: number = Math.max(
      1,
      Math.ceil((props.end - props.start) / HUMAN_TRAJECTORY_STEP),
    );
    const dt: number = (props.end - props.start) / count;
    return { count, dt, decay: Math.exp(-omega * dt) };
  }

  function prepare(
    props: IHumanTrajectorySpan,
    last: number = props.end,
  ): (t: number) => number {
    const start: number = props.start;
    const { count, dt, decay }: IHumanTrajectoryGrid = grid(props);
    const knots: number[] = [props.startPosition];
    let c: number = prepareCentre(props, start)(props.startPosition);
    // Preserve the full grid spacing and every predecessor in the
    // recurrence. The cubic on interval i reads through knot i+2.
    const end: number =
      dt === 0
        ? count
        : Math.min(count, Math.max(0, Math.floor((last - start) / dt)) + 2);
    for (let i: number = 1; i <= end; i++) {
      const t: number = start + i * dt;
      const target: number = props.target(t - dt / 2);
      const next: number = target + (c - target) * decay;
      knots.push(fit(prepareCentre(props, t), knots[i - 1]! + (next - c), next));
      c = next;
    }

    const cut: number | undefined = last >= props.end ? undefined : last;
    const place: (t: number) => number = interpolate(knots, count, dt, start, cut);
    if (cut === undefined) return place;
    const held: number = place(cut);
    return (t: number): number => (t >= cut ? held : place(t));
  }

  // Only the kneel's separate landing-height writer reads this endpoint.
  function end(props: IHumanTrajectorySpan): number {
    const { count, dt, decay }: IHumanTrajectoryGrid = grid(props);
    const start: number = prepareCentre(props, props.start)(props.startPosition);
    // The scalar response needs every predecessor. Hip placements do not
    // feed that response. Drake a09e1934, first_order_low_pass_filter.h.
    let wanted: number = start;
    for (let i: number = 1; i <= count; i++) {
      const target: number = props.target(props.start + i * dt - dt / 2);
      wanted = target + (wanted - target) * decay;
    }
    const centre: (along: number) => number = prepareCentre(
      props,
      props.start + count * dt,
    );
    const along: number = fit(
      centre,
      props.startPosition + (wanted - start),
      wanted,
    );
    const residual: number = Math.abs(centre(along) - wanted);
    return residual <= AutoMovieEngineFilmTolerance.REFINEMENT
      ? along
      : prepare(props)(props.end);
  }

  return { prepare, end };
}

interface IHumanTrajectorySpan extends Omit<
  IAutoMovieMotionHumanTrajectory.IProps,
  "body" | "yaw" | "posture"
> {
  /** Bind the frame at a knot, then place the hips for each correction. */
  posture: (t: number) => (along: number) => IAutoMovieMotionHumanPosture;
}

interface IHumanTrajectoryGrid {
  count: number;
  dt: number;
  decay: number;
}

interface IHumanTrajectorySolver {
  prepare: (span: IHumanTrajectorySpan, last?: number) => (t: number) => number;
  end: (span: IHumanTrajectorySpan) => number;
}

/*
 * The trajectory's cubic through its solved knots, bound outside the construction
 * scope so no posture, FK or ROM state is reachable from it: the knot
 * interval clamped to the span, and Catmull-Rom cubic coefficients through the
 * last observable interval. A span of no length has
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
  const coefficients: Float64Array = new Float64Array(3 * (lastInterval + 1));
  let left: number = (knots[1]! - knots[0]!) / 2;
  for (let i: number = 0; i <= lastInterval; i++) {
    const right: number = (knots[Math.min(count, i + 2)]! - knots[i]!) / 2;
    const delta: number = knots[i + 1]! - knots[i]!;
    coefficients[3 * i] = left;
    coefficients[3 * i + 1] = 3 * delta - 2 * left - right;
    coefficients[3 * i + 2] = left + right - 2 * delta;
    left = right;
  }
  return (t: number): number => {
    const x: number = Math.min(count, Math.max(0, (t - start) / dt));
    const i: number = Math.min(count - 1, Math.floor(x));
    const s: number = x - i;
    if (s === 0) return knots[i]!;
    if (s === 1) return knots[i + 1]!;
    const offset: number = 3 * i;
    return knots[i]! + s * (
      coefficients[offset]! + s * (
        coefficients[offset + 1]! + s * coefficients[offset + 2]!
      )
    );
  };
}
