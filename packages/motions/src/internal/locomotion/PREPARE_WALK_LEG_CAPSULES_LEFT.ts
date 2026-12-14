import { AutoMovieCoreBoneIndex } from "@automovie/core";

import type { IPrepareWalkLegCapsulesBones as IBones } from "./IPrepareWalkLegCapsulesBones";

export const PREPARE_WALK_LEG_CAPSULES_LEFT: readonly IBones[] = [
  {
    bone: "leftUpperLeg",
    index: AutoMovieCoreBoneIndex.leftUpperLeg,
    child: AutoMovieCoreBoneIndex.leftLowerLeg,
  },
  {
    bone: "leftLowerLeg",
    index: AutoMovieCoreBoneIndex.leftLowerLeg,
    child: AutoMovieCoreBoneIndex.leftFoot,
  },
  {
    bone: "leftFoot",
    index: AutoMovieCoreBoneIndex.leftFoot,
    child: undefined,
  },
  {
    bone: "leftToes",
    index: AutoMovieCoreBoneIndex.leftToes,
    child: undefined,
  },
];
