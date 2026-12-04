import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareWardrobeArmGrip } from "../../internal/apparel/hands/prepareWardrobeArmGrip";
import { prepareWardrobeGrip } from "../../internal/apparel/hands/prepareWardrobeGrip";
import { createWardrobeRefusal } from "../../internal/apparel/hands/createWardrobeRefusal";
import type { SelectWardrobeSleeveRoll } from "../../internal/wardrobe/SelectWardrobeSleeveRoll";

/** Choose one roll that takes the passage keys within the site limit. */
export function prepareHumanThreadRoll(
  { body, entry }: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): SelectWardrobeSleeveRoll {
  const put = prepareWardrobeArmGrip(body, side);
  const read = prepareWardrobeGrip(body, side);
  return (points, rotations): IAutoMovieQuaternion => {
    let least: number = Infinity;
    for (const rotation of rotations) {
      let miss: number = 0;
      for (const position of points) {
        const actual: IAutoMovieVector3 = read(
          put(entry.posture, { position, rotation }),
        ).position;
        miss = Math.max(miss, AutoMovieEngineVector3.distance(actual, position));
        if (miss >= least) break;
      }
      if (miss <= AutoMovieEngineFilmTolerance.SITE) return rotation;
      least = Math.min(least, miss);
    }
    throw createWardrobeRefusal(
      "reach",
      least,
      "the posed grip cannot take the sleeve's entry, opening and exit in one roll",
    );
  };
}
