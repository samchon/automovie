import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { laidPlace } from "../../gesture/laidPlace";
import { sided } from "../../social-act/sided";
import type { IExerciseMove } from "../IExerciseMove";

/** The working palm lies down the back behind the neck; the other hand draws its elbow in. */
export const BEHIND_NECK: IExerciseMove.Places = (side) => {
  const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
  const elbow: IAutoMovieMotionFrameTarget = laidPlace(other, {
    region: sided("elbow", side),
    link: "chest",
    normal: { x: 0, y: 1, z: 0 },
    fingers: { x: -1, y: 0, z: 0 },
  });
  return {
    [side]: {
      surface: "palm",
      touch: true,
      at: laidPlace(side, {
        region: "upperBack",
        link: "chest",
        normal: { x: 0, y: 0, z: -1 },
        fingers: { x: 0, y: -1, z: 0 },
      }),
    },
    [other]: { surface: "palm", touch: true, at: elbow },
  };
};
