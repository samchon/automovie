import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrameFixedPoint } from "../jump/prepareHumanFrameFixedPoint";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";

/**
 * One side: its knee's rest place and body-local contact, then the heading's
 * rotation, then its goal under a root on an ankle.
 */
export function prepareStandingLegGoal(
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
