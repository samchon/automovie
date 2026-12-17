import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import { readHumanDigitBones } from "../hand-kinematics/readHumanDigitBones";
import { SIDES } from "../reference-frames/SIDES";
import { HUMAN_ARM_PLAYED_FINGERS } from "./HUMAN_ARM_PLAYED_FINGERS";

/** Both hands' digit bones in playback order, proximal joints first. */
export const HUMAN_ARM_PLAYED_BONES: readonly AutoMovieHumanoidBone[] = SIDES.flatMap(
  (side: AutoMovieHumanSide): AutoMovieHumanoidBone[] =>
    HUMAN_ARM_PLAYED_FINGERS.flatMap((name: string): AutoMovieHumanoidBone[] =>
      readHumanDigitBones(side, name),
    ),
);
