import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import type { IPrepareWalkLegCapsulesBones as IBones } from "./IPrepareWalkLegCapsulesBones";

export const PREPARE_WALK_LEG_CAPSULES_LEFT: readonly IBones[] = [
  {
    bone: "leftUpperLeg",
    index: AutoMovieEngineBoneIndex.leftUpperLeg,
    child: AutoMovieEngineBoneIndex.leftLowerLeg,
  },
  {
    bone: "leftLowerLeg",
    index: AutoMovieEngineBoneIndex.leftLowerLeg,
    child: AutoMovieEngineBoneIndex.leftFoot,
  },
  {
    bone: "leftFoot",
    index: AutoMovieEngineBoneIndex.leftFoot,
    child: undefined,
  },
  {
    bone: "leftToes",
    index: AutoMovieEngineBoneIndex.leftToes,
    child: undefined,
  },
];
