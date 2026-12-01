import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanFreeCurve } from "../../posture/internal/prepareHumanFreeCurve";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareJumpAirborne } from "./jumpAirborne";
import type { IJumpAirborneShape } from "./jumpAirborne";
import type { IHumanPosturePreparationPrepared } from "../../posture/internal/IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationPlaced } from "../../posture/internal/IHumanPosturePreparationPlaced";
import { humanPosturePreparationPlaced } from "../../posture/internal/humanPosturePreparationPlaced";
import type { IJumpAirbornePrepared } from "./jumpAirborne";
import type { IPrepareHumanFreeCurveReader } from "../../posture/internal/IPrepareHumanFreeCurveReader";

/*
 * Prepare the jump's free-flight reader so a single canonical solve supplies
 * both its mass offset and its translated displayed posture for each query.
 * Original clinical joints and free leg demands stay in the posture, and the
 * placed solve travels with it (`IHumanPosturePreparationPlaced`).
 * Parameter body: The plan's unchanged body.
 * Parameter model: Its physical mass model.
 * Parameter shape: The same achieved endpoints and authored free-goal interpolation
 * used throughout flight.
 * Parameter duration: Physical flight duration in seconds for the
 * velocity-continuation angular resolution law.
 * Returns: A reader of flight share in [0,1] and demanded world COM in metres,
 * optionally borrowing its synchronous parent's exact FK source and genuine
 * same-body ROM projector.
 */
export function prepareJumpFlight(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
  shape: IJumpAirborneShape,
  duration: number,
): IPrepareJumpFlightReader {
  const requested: Set<AutoMovieHumanoidBone> = new Set();
  for (const segment of model.segments) requested.add(segment.bone);
  const shapeAt: IJumpAirbornePrepared =
    prepareJumpAirborne(shape);
  const root: IAutoMovieVector3 = { ...shape.start.root };
  const curve: IPrepareHumanFreeCurveReader = prepareHumanFreeCurve(
    body,
    (share: number): IAutoMovieMotionHumanPosture => shapeAt(root, share),
    duration,
  );

  return (
    share: number,
    centre: IAutoMovieVector3,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IHumanPosturePreparationPlaced => {
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution(resolution);
    const prepared: IHumanPosturePreparationPrepared = curve(
      share,
      read,
      projection,
    );
    return humanPosturePreparationPlaced(
      prepared,
      model,
      requested,
      centre,
      read,
    );
  };
}

/*
 * Native jump flight shape reader.
 */

/*
 * Read the achieved shape at the requested ballistic centre.
 */
export interface IPrepareJumpFlightReader {
  /*
   * Normalized flight share, world COM, and an optional current native
   * FK/projector loan.
   */
  (
    share: number,
    centre: IAutoMovieVector3,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IHumanPosturePreparationPlaced;
}
