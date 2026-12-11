import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
} from "@automovie/interface";

import { MOTION_TRAJECTORY_INTEGRATION_STEP } from "./MOTION_TRAJECTORY_INTEGRATION_STEP";
import { admitMotionTrajectoryInterval } from "./admitMotionTrajectoryInterval";
import { integrateFixedMotionTrajectory } from "./integrateFixedMotionTrajectory";
import { prepareDormandPrinceTrajectory } from "./prepareDormandPrinceTrajectory";

/**
 * Integrate the admitted vector and optional body orientation.
 *
 * Fixed states use Runge–Kutta–Munthe-Kaas and may stop at a dense event root.
 * The adaptive branch owns its step attempts and physical error checks.
 */
export function integrateMotionTrajectoryDynamics(
  props: IAutoMovieIntegrateMotionTrajectory.IFixedProps,
): IAutoMovieResult.ISuccess<IAutoMovieIntegrateMotionTrajectory.ITrajectory, IAutoMovieTrajectoryIntegrationError>;
export function integrateMotionTrajectoryDynamics(
  props: IAutoMovieIntegrateMotionTrajectory.IProps,
): IAutoMovieResult<IAutoMovieIntegrateMotionTrajectory.ITrajectory, IAutoMovieTrajectoryIntegrationError>;
export function integrateMotionTrajectoryDynamics(
  props: IAutoMovieIntegrateMotionTrajectory.IProps,
): IAutoMovieResult<IAutoMovieIntegrateMotionTrajectory.ITrajectory, IAutoMovieTrajectoryIntegrationError> {
  const h: number = props.h ?? MOTION_TRAJECTORY_INTEGRATION_STEP;
  admitMotionTrajectoryInterval(props.start, props.end, h);
  const n: number = props.x0.length;
  const oriented: boolean = props.q0 !== undefined;
  if (
    props.rotationDefect !== undefined &&
    (!oriented || props.tolerance === undefined)
  )
    throw new Error(
      "Continuous rotation-defect control requires an orientation and adaptive tolerance",
    );
  if (n === 0 && !oriented)
    throw new Error("integrateMotionTrajectory: the state is empty");
  const rate: IAutoMovieIntegrateMotionTrajectory.IProps["f"] = (
    t: number,
    x: readonly number[],
    q: IAutoMovieQuaternion | null,
  ): IAutoMovieIntegrateMotionTrajectory.IRate => {
    const r: IAutoMovieIntegrateMotionTrajectory.IRate = props.f(t, x, q);
    if (r.dx.length !== n)
      throw new Error(
        `integrateMotionTrajectory: f returned ${r.dx.length} rates for ${n} states`,
      );
    if (oriented && r.w === undefined)
      throw new Error(
        "integrateMotionTrajectory: f returned no angular velocity for the orientation",
      );
    return r;
  };
  if (props.tolerance !== undefined) {
    const { relative, absolute } = props.tolerance;
    if (relative < 0 || absolute < 0 || relative + absolute <= 0)
      throw new Error(
        `integrateMotionTrajectory: the tolerance ${relative} relative and ${absolute} absolute is not non-negative and non-zero`,
      );
    const blocks: readonly number[] | undefined = props.tolerance.blocks;
    if (blocks !== undefined) {
      let dimensions: number = 0;
      let valid: boolean = true;
      for (const width of blocks) {
        if (width <= 0) {
          valid = false;
          break;
        }
        dimensions += width;
      }
      if (!valid || dimensions !== n)
        throw new Error(
          "integrateMotionTrajectory: error blocks must be positive integers partitioning the vector state",
        );
    }
    return prepareDormandPrinceTrajectory(props, rate, h);
  }
  return { success: true, value: integrateFixedMotionTrajectory(props, rate, h) };
}
