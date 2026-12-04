import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFrameFixedPoint } from "../../posture/internal/prepareHumanFrameFixedPoint";
import { STAND_TOE_OUT } from "../../internal/foot-support/STAND_TOE_OUT";

/*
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
  const left: ReturnType<typeof prepareFoot> = prepareFoot(
    body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!,
    prepareHumanFootOffset(body, "left", "mtp")(),
    toeOut,
  );
  const right: ReturnType<typeof prepareFoot> = prepareFoot(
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

/*
 * One side: its knee's rest place and body-local contact, then the heading's
 * rotation, then its goal under a root on an ankle.
 */
function prepareFoot(
  knee: IAutoMovieVector3,
  contact: IAutoMovieVector3,
  turn: number,
): (
  yaw: number,
) => (
  root: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  return (yaw: number) => {
    const heading: number = yaw + turn;
    const rest: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanFrameFixedPoint(yaw, knee);
    const ahead: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanFrameFixedPoint(heading, { x: 0, y: 0, z: 1 });
    const rotation: IAutoMovieQuaternion = humanFrameTurn(heading);
    return (root, ankle) => ({
      point: ankle,
      bend: ahead(rest(root)),
      rotation: { ...rotation },
      planted: true,
      contact: { ...contact },
    });
  };
}
