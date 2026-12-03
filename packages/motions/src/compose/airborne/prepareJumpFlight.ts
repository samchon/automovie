import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFreeCurve } from "../../posture/internal/prepareHumanFreeCurve";
import { prepareJumpAirborne } from "./jumpAirborne";
import type { IJumpAirborneShape } from "./jumpAirborne";
import type { IHumanPosturePreparationPrepared } from "../../posture/internal/IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationPlaced } from "../../posture/internal/IHumanPosturePreparationPlaced";
import { prepareHumanPosturePreparationPlaced } from "../../posture/internal/humanPosturePreparationPlaced";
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
 * Parameter end: The physical flight's end in seconds since take-off, for the
 * velocity-continuation angular resolution law.
 * Returns: A reader of the flight's ratio in [0,1] and demanded world COM in
 * metres.
 */
export function prepareJumpFlight(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
  shape: IJumpAirborneShape,
  end: number,
): IPrepareJumpFlightReader {
  const requested: AutoMovieHumanoidBone[] = model.segments.map(
    (segment): AutoMovieHumanoidBone => segment.bone,
  );
  const curve: IPrepareHumanFreeCurveReader = prepareHumanFreeCurve(
    body,
    prepareJumpAirborne(shape)({ ...shape.start.root }),
    end,
  );
  const placed: ReturnType<typeof prepareHumanPosturePreparationPlaced> =
    prepareHumanPosturePreparationPlaced(body, model, requested);

  return (
    ratio: number,
    centre: IAutoMovieVector3,
  ): IHumanPosturePreparationPlaced => {
    const prepared: IHumanPosturePreparationPrepared = curve(ratio);
    return placed(prepared)(centre);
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
   * The flight's ratio and the world COM.
   */
  (ratio: number, centre: IAutoMovieVector3): IHumanPosturePreparationPlaced;
}
