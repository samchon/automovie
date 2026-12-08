import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBalanceCentre } from "../../balance-reading/prepareHumanBalanceCentre";
import { HUMAN_TRAJECTORY_CORRECTIONS } from "./HUMAN_TRAJECTORY_CORRECTIONS";
import { HUMAN_TRAJECTORY_STEP } from "./HUMAN_TRAJECTORY_STEP";
import type { IHumanTrajectoryGrid } from "./IHumanTrajectoryGrid";
import type { IHumanTrajectorySolver } from "./IHumanTrajectorySolver";
import type { IHumanTrajectorySpan } from "./IHumanTrajectorySpan";
import { interpolate } from "./interpolate";

/** Bind the body's mass and heading once for its trajectory stages. */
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
    const posture: ReturnType<IHumanTrajectorySpan["posture"]> = props.posture(
      t,
    );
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
      knots.push(
        fit(prepareCentre(props, t), knots[i - 1]! + (next - c), next),
      );
      c = next;
    }

    const cut: number | undefined = last >= props.end ? undefined : last;
    const place: (t: number) => number = interpolate(
      knots,
      count,
      dt,
      start,
      cut,
    );
    if (cut === undefined) return place;
    const held: number = place(cut);
    return (t: number): number => (t >= cut ? held : place(t));
  }

  // Only the kneel's separate landing-height writer reads this endpoint.
  function end(props: IHumanTrajectorySpan): number {
    const { count, dt, decay }: IHumanTrajectoryGrid = grid(props);
    const start: number = prepareCentre(props, props.start)(
      props.startPosition,
    );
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
