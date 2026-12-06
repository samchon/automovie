import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import type { IPrepareWalkLegCapsulesBones as IBones } from "./IPrepareWalkLegCapsulesBones";

export const PREPARE_WALK_LEG_CAPSULES_RIGHT: readonly IBones[] = [
  {
    bone: "rightUpperLeg",
    index: AutoMovieEngineBoneIndex.rightUpperLeg,
    child: AutoMovieEngineBoneIndex.rightLowerLeg,
  },
  {
    bone: "rightLowerLeg",
    index: AutoMovieEngineBoneIndex.rightLowerLeg,
    child: AutoMovieEngineBoneIndex.rightFoot,
  },
  {
    bone: "rightFoot",
    index: AutoMovieEngineBoneIndex.rightFoot,
    child: undefined,
  },
  {
    bone: "rightToes",
    index: AutoMovieEngineBoneIndex.rightToes,
    child: undefined,
  },
];
