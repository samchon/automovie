import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import { prepareFloorEntryBetween } from "./floorEntry";

/*
 * The release from a standing entry's first phase into the second
 * (`floorEntry.between`): from the frozen posture placed at the first phase's
 * end to the posture placed at the second's.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `release`.
 */
export function prepareLieDownRelease(
  prepared: ILieDownReleasePrepared,
): LieDownReleaseRelease {
  const { body, from, to }: ILieDownReleasePrepared = prepared;
  return prepareFloorEntryBetween(
    body,
    GymnasticsFlight.prepareFrozen(body)(from),
    to,
  );
}

/*
 * The `release` of `lieDown.plan`, built from what that plan prepared.
 */

/*
 * The first unplanted phase begins at its actual released joints.
 */
export type LieDownReleaseRelease = (
  weight: number,
) => IAutoMovieMotionHumanPosture;

/*
 * What `lieDown.plan` prepared for its `release`.
 */
export interface ILieDownReleasePrepared {
  /*
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The posture placed at the first phase's end.
   */
  from: IAutoMovieMotionHumanPosture;

  /*
   * The posture placed at the second's.
   */
  to: IAutoMovieMotionHumanPosture;
}
