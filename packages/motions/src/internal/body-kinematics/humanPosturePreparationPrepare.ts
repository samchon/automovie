import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanPosturePreparationPrepared } from "../posture-curves/IHumanPosturePreparationPrepared";
import type { IHumanPostureRoute } from "../../posture/internal/IHumanPostureRoute";
import { humanPostureRawEligible } from "../posture-curves/humanPostureRawEligible";
import { prepareAssembleHumanPosture } from "./prepareAssembleHumanPosture";
import { prepareFitHumanPosture } from "./prepareFitHumanPosture";

/*
 * Solve authoring at this explicit preparation boundary. The authoring is a
 * value: the caller does not change it once it is prepared, so the
 * preparation keeps it as given, and its public pose is the solve's own,
 * equally a value.
 * Parameter body: The performer's body.
 * Parameter policy: The limb fits' solver policy: a free curve's target is
 * solved by the continuous one; ordinary when absent.
 * Returns: The stage of the authoring and each limb's nearby fit to continue,
 * none when absent, giving the preparation.
 */
export function humanPosturePreparationPrepare(
  body: IAutoMovieMotionHumanBody,
  policy: IHumanPostureRoute["policy"] = "ordinary",
): (
  posture: IAutoMovieMotionHumanPosture,
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
) => IHumanPosturePreparationPrepared {
  const route: IHumanPostureRoute = { assembled: true, policy };
  const fit = prepareFitHumanPosture(body, undefined, route);
  const assemble = prepareAssembleHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear = {},
  ): IHumanPosturePreparationPrepared => {
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      fit(assemble(posture), near);
    return {
      pose: solved.pose,
      source: {
        body,
        raw: posture,
        solved,
        placeable: humanPostureRawEligible(posture),
      },
    };
  };
}
