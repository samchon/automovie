import { AutoMovieCoreBoneIndex } from "@automovie/core";

import type { IPrepareWalkLegCapsulesBones as IBones } from "./IPrepareWalkLegCapsulesBones";

export const PREPARE_WALK_LEG_CAPSULES_RIGHT: readonly IBones[] = [
  {
    bone: "rightUpperLeg",
    index: AutoMovieCoreBoneIndex.rightUpperLeg,
    child: AutoMovieCoreBoneIndex.rightLowerLeg,
  },
  {
    bone: "rightLowerLeg",
    index: AutoMovieCoreBoneIndex.rightLowerLeg,
    child: AutoMovieCoreBoneIndex.rightFoot,
  },
  {
    bone: "rightFoot",
    index: AutoMovieCoreBoneIndex.rightFoot,
    child: undefined,
  },
  {
    bone: "rightToes",
    index: AutoMovieCoreBoneIndex.rightToes,
    child: undefined,
  },
];
