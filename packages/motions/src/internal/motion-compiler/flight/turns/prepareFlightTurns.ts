import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionAirborneRotation,
  AutoMovieCoreMotionAirborneTakeoff,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
} from "@automovie/interface";

import { prepareAssembleSelectedHumanPosture } from "../../../body-kinematics/prepareAssembleSelectedHumanPosture";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import { humanPostureHeading } from "../../../body-kinematics/humanPostureHeading";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";
import { withContactWarnings } from "../../../partner-contact/withContactWarnings";
import { admitFlightTurns } from "./admitFlightTurns";
import type { IFlightTurn } from "./IFlightTurn";

/**
 * The take-off frame Core's solve reports a sagittal somersault in.
 *
 * The posture's canonical axes are +X left, +Y up and +Z forward
 * (`AutoMovieCoreHumanoidRestFrame`). `IAutoMovieMotionHumanFlight.ITurns`
 * defines a sagittal somersault as a positive turn toward the performer's left;
 * with those axes, a positive right-handed turn carries +Y toward +X about -Z.
 * Core's solve always measures the somersault about its frame's +X axis, so the
 * sagittal frame takes +X to -Z by a right-handed quarter turn about +Y: the
 * half-angle quaternion is `(0, sin(π/4), 0, cos(π/4))`.
 */
const SAGITTAL_FRAME: IAutoMovieQuaternion = AutoMovieCoreQuaternion.create(
  0,
  Math.SQRT1_2,
  0,
  Math.SQRT1_2,
);

/**
 * Turn a body in torque-free flight through the declared somersaults and
 * twists.
 *
 * The angular momentum comes from `AutoMovieCoreMotionAirborneTakeoff.prepareSolve`
 * (Yeadon, Atha and Hales 1990, "The simulation of aerial movement IV",
 * J. Biomech. 23(1); Yeadon 1993, "The biomechanics of twisting somersaults",
 * J. Sports Sci. 11) on the shape history `AutoMovieCoreMotionAirborneRotation`
 * builds about the root frame (Yeadon, Atha and Hales 1990, "The simulation of
 * aerial movement II", J. Biomech. 23(1)). The shape closes at `start` and
 * opens at `end` as the caller's shape reader gives its joints.
 *
 * @param jointsAt The root-frame joints at an action second.
 * @param posture The displayed posture at the release, for the take-off frame.
 * @param path The flight's axis in the authoring tree, for refusals.
 */
export function prepareFlightTurns(
  context: IAutoMovieMotionHumanActionContext,
  turns: IAutoMovieMotionHumanFlight.ITurns,
  posture: IAutoMovieMotionHumanPosture,
  jointsAt: (time: number) => IAutoMovieMotionHumanPosture["joints"],
  start: number,
  end: number,
  path: string,
): IAutoMovieResult<IFlightTurn, IAutoMovieMotionError, null> {
  const admitted: ReturnType<typeof admitFlightTurns> = admitFlightTurns(
    turns,
    path,
    context.offset,
  );
  if (!admitted.success) return admitted;
  const declared = admitted.value;
  const flat: IAutoMovieMotionHumanPosture = {
    ...posture,
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    limbs: {},
  };
  const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> =
    prepareAssembleSelectedHumanPosture(context.body, context.body.skeleton.bones);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(context.body);
  const shape: (time: number) => IAutoMovieResolvedBones = (
    time: number,
  ) => bones(assemble({ ...flat, joints: jointsAt(time) }).pose);
  const history: ReturnType<typeof AutoMovieCoreMotionAirborneRotation.prepareHistory> =
    AutoMovieCoreMotionAirborneRotation.prepareHistory(
      context.body.massModel,
      shape,
      { start, end },
    );
  const q0: IAutoMovieQuaternion = humanPostureHeading(posture);
  const frame: IAutoMovieQuaternion | undefined = declared.axis === "sagittal"
    ? SAGITTAL_FRAME
    : undefined;
  const solved: ReturnType<typeof AutoMovieCoreMotionAirborneTakeoff.prepareSolve> =
    AutoMovieCoreMotionAirborneTakeoff.prepareSolve({
      history,
      start,
      end,
      q0,
      ...(frame === undefined ? {} : { frame }),
      somersault: declared.somersaults,
      twist: declared.twists,
      tolerance: (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
    });
  const warnings: IAutoMovieMotionError[] = (solved.warnings ?? []).map(
    (source: IAutoMovieTrajectoryIntegrationError): IAutoMovieMotionError =>
      finding(source, source.severity),
  );
  const notices: Pick<
    IAutoMovieResult<IFlightTurn, IAutoMovieMotionError>,
    "warnings"
  > = warnings.length === 0 ? {} : { warnings };
  if (!solved.success) return refused(solved.errors, notices);
  if (!solved.value.met)
    return withContactWarnings(
      refuseHumanMotion({
        kind: "parameter",
        axis: `${path}.${Math.abs(solved.value.residual.twist) > Math.abs(solved.value.residual.somersault) ? "twists" : "somersaults"}`,
        value: [turns.somersaults, declared.twists],
        reason: "the take-off solver could not reach the requested terminal attitude",
        fix: "reduce the turns or increase the flight duration",
      }, context.offset + end),
      notices,
    );
  return { success: true, value: { orientation: solved.value.flight.orientation }, ...notices };

  function refused(
    errors: readonly IAutoMovieTrajectoryIntegrationError[],
    notices: Pick<
      IAutoMovieResult<IFlightTurn, IAutoMovieMotionError>,
      "warnings"
    >,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return {
      success: false,
      value: null,
      errors: errors.map((source: IAutoMovieTrajectoryIntegrationError): IAutoMovieMotionError =>
        finding(source, source.severity),
      ),
      ...notices,
    };
  }

  function finding(
    source: IAutoMovieTrajectoryIntegrationError,
    severity: IAutoMovieMotionError["severity"],
  ): IAutoMovieMotionError {
    return toHumanMotionError({
      kind: "reach",
      axis: `${path}.rotation`,
      value: source.time,
      reason: source.reason,
      fix: source.fix,
      source,
    }, context.offset + source.time, undefined, severity);
  }
}
