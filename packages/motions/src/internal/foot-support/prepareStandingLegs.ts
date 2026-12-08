import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";
import { prepareStandingLegGoal } from "./prepareStandingLegGoal";

/**
 * Prepare the standing law's planted leg goals of a body: its
 * metatarsophalangeal contacts, then for one heading the two toe-out headings,
 * then the knees from the current root and the supplied world-metre ankle
 * targets.
 * Parameter body: The unchanged body.
 * Parameter toeOut: The standing law's outward progression angle, degrees.
 * Returns: By the stance's heading, degrees about +Y, a fresh pair of planted
 * leg goals for a root and two ankle points.
 */
export function prepareStandingLegs(
  body: IAutoMovieMotionHumanBody,
  toeOut: number = STAND_TOE_OUT,
): (
  yaw: number,
) => (
  root: IAutoMovieVector3,
  feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
) => IAutoMovieMotionHumanPosture["limbs"] {
  const left: ReturnType<typeof prepareStandingLegGoal> = prepareStandingLegGoal(
    body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!,
    prepareHumanFootOffset(body, "left", "mtp")(),
    toeOut,
  );
  const right: ReturnType<typeof prepareStandingLegGoal> = prepareStandingLegGoal(
    body.rest[AutoMovieEngineBoneIndex.rightLowerLeg]!,
    prepareHumanFootOffset(body, "right", "mtp")(),
    -toeOut,
  );
  return (yaw: number) => {
    const leftLeg: ReturnType<typeof left> = left(yaw);
    const rightLeg: ReturnType<typeof right> = right(yaw);
    return (root, feet) => ({
      leftLeg: leftLeg(root, feet.left),
      rightLeg: rightLeg(root, feet.right),
    });
  };
}
