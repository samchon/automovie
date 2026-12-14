import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { wardrobeFootMaterial } from "../wardrobeFootMaterial";
import { prepareReadFootBones } from "./prepareReadFootBones";

/** Certify both planted/held ankles and reject chair and other-leg intrusion. */
export function prepareWardrobeFootLegFeasible(
  body: IAutoMovieMotionHumanBody,
  material: ReturnType<typeof wardrobeFootMaterial>,
): (posture: IAutoMovieMotionHumanPosture) => boolean {
  const sides = [
    "left",
    "right",
  ] as const satisfies readonly AutoMovieHumanSide[];
  const bones: readonly AutoMovieHumanoidBone[] = sides.flatMap((side) =>
    [`${side}UpperLeg`, `${side}LowerLeg`, `${side}Foot`, `${side}Toes`] as const,
  );
  const read = prepareReadFootBones(body, bones);
  return (posture): boolean => {
    const resolved = read(posture);
    return sides.every((side) => {
      const wanted = posture.limbs[`${side}Leg`]?.point;
      const reached = resolved[AutoMovieCoreBoneIndex[`${side}Foot`]];
      return wanted === undefined || (reached !== undefined &&
        AutoMovieCoreVector3.distance(wanted, reached.worldPosition) <= AutoMovieCoreFilmTolerance.SITE);
    }) && material(resolved) === undefined;
  };
}
