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

import { assemblePosture } from "../../body/assemblePosture";
import { readPoseBones } from "../../body/readPoseBones";
import { readPostureHeading } from "../../body/readPostureHeading";
import { refuseMotion } from "../../diagnostics/refuseMotion";
import { toMotionError } from "../../diagnostics/toMotionError";
import { withStageWarnings } from "../../diagnostics/withStageWarnings";
import { admitFlightTurns } from "./admitFlightTurns";
import type { IFlightTurn } from "./IFlightTurn";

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
  const assemble: ReturnType<typeof assemblePosture> =
    assemblePosture(context.body);
  const bones: ReturnType<typeof readPoseBones> = readPoseBones(context.body);
  const shape: (time: number) => IAutoMovieResolvedBones = (
    time: number,
  ) => bones(assemble({ ...flat, joints: jointsAt(time) }).pose);
  const history: ReturnType<typeof AutoMovieCoreMotionAirborneRotation.prepareHistory> =
    AutoMovieCoreMotionAirborneRotation.prepareHistory(
      context.body.massModel,
      shape,
      { start, end },
    );
  const q0: IAutoMovieQuaternion = readPostureHeading(posture);
  const frame: IAutoMovieQuaternion | undefined = declared.axis === "sagittal"
    ? AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90)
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
    return withStageWarnings(
      refuseMotion({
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
    return toMotionError({
      kind: "reach",
      axis: `${path}.rotation`,
      value: source.time,
      reason: source.reason,
      fix: source.fix,
      source,
    }, context.offset + source.time, undefined, severity);
  }
}
