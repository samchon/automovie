import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HEAD } from "./HEAD";

export const UPPER: readonly AutoMovieHumanoidBone[] = [
  ...HEAD,
  "neck",
  "chest",
  "upperChest",
  "leftShoulder",
  "rightShoulder",
];
