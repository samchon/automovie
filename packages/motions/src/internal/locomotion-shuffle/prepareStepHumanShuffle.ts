import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import type { IFoot } from "./prepare-step-human-shuffle/IFoot";
import { prepareCentre } from "./prepare-step-human-shuffle/prepareCentre";
import { prepareFoot } from "./prepare-step-human-shuffle/prepareFoot";

/**
 * One step of a stance, closed form: each foot's place is turned about the
 * pivot's ball (or the middle of the two ankles) and moved. On a last step that
 * changes lead each foot lands on the mirror, across the facing through the
 * stance's middle, of the other foot's place. The first step sets an airborne
 * entry foot down at the height the other foot bears at.
 */
export function prepareStepHumanShuffle(
  body: IAutoMovieMotionHumanBody,
  shuffle: IHumanShuffle,
): (feet: IHumanShuffleFeet, index: number) => IHumanShuffleFeet {
  const centreOf: (feet: IHumanShuffleFeet) => IAutoMovieVector3 =
    prepareCentre(body, shuffle.pivot);
  const left: IFoot = prepareFoot(body, shuffle, "left");
  const right: IFoot = prepareFoot(body, shuffle, "right");
  return (feet: IHumanShuffleFeet, index: number): IHumanShuffleFeet => {
    const centre: IAutoMovieVector3 = centreOf(feet);
    const mirrored: boolean = shuffle.swap && index === shuffle.count - 1;
    return {
      left: left(feet.left, feet.right, centre, mirrored, index),
      right: right(feet.right, feet.left, centre, mirrored, index),
      centre,
    };
  };
}
