import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { StrikingBody } from "../../striking/internal/StrikingBody";
import { prepareLieDownFootPins } from "./prepareLieDownFootPins";
import type { IFloorEntryStart } from "./floorEntry";
import type { AutoMovieHumanoidBone, IAutoMovieResolvedBone } from "@automovie/interface";

/*
 * The feet's pins of a standing entry's first phase (`prepareLieDownFootPins`),
 * between the stand's feet and the feet where that phase ends; none for an
 * entry already down.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `plants`.
 */
export function lieDownPins(
  prepared: ILieDownPinsPrepared,
): LieDownPinsPins | undefined {
  const {
    entered,
    body,
    readFeet,
    stoodPose,
    readAtPlan,
    projectAtPlan,
    posedAt,
  }: ILieDownPinsPrepared = prepared;
  return entered === null
    ? prepareLieDownFootPins(
        body,
        readFeet(stoodPose, readAtPlan, projectAtPlan),
        readFeet(posedAt(0, 1), readAtPlan, projectAtPlan),
      )
    : undefined;
}

/*
 * The `plants` of `lieDown.plan`, built from what that plan prepared.
 */

/*
 * The pivot writer for the standing route.
 */
export type LieDownPinsPins = ReturnType<typeof prepareLieDownFootPins> | undefined;

/*
 * What `lieDown.plan` prepared for its `plants`.
 */
export interface ILieDownPinsPrepared {
  /*
   * The `entered` `lieDown.plan` prepared.
   */
  entered: IFloorEntryStart["entered"];

  /*
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The `readFeet` `lieDown.plan` prepared.
   */
  readFeet: (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;

  /*
   * The `stoodPose` `lieDown.plan` prepared.
   */
  stoodPose: IAutoMovieMotionHumanPosture;

  /*
   * The `readAtPlan` `lieDown.plan` prepared.
   */
  readAtPlan: IAutoMoviePoseResolution.Getter;

  /*
   * The `projectAtPlan` `lieDown.plan` prepared.
   */
  projectAtPlan: IAutoMovieMotionHumanPosture.Projection;

  /*
   * The `posedAt` `lieDown.plan` prepared.
   */
  posedAt: (index: number, u: number) => IAutoMovieMotionHumanPosture;
}
