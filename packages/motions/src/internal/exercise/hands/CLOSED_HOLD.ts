import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { handPlace } from "../../gesture/handPlace";
import type { IExerciseMove } from "../IExerciseMove";

/**
 * A couple's closed hold with no partner in it: the working hand lies round a back an
 * arm's length ahead, the other is offered out at the height of the shoulder.
 */
export const CLOSED_HOLD: IExerciseMove.Places = (side) => {
  const offered: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
  return {
    [side]: {
      surface: "palm",
      at: handPlace(side, {
        from: { region: "sternum" },
        out: 0.3,
        up: 0.1,
        ahead: 1.2,
        fingers: { x: -1, y: 0, z: 0 },
        palm: { x: 0, y: 0, z: -1 },
      }),
    },
    [offered]: {
      surface: "palm",
      at: handPlace(offered, {
        from: { side: "shoulder" },
        out: 1.1,
        up: 0.1,
        ahead: 1,
        fingers: { x: 0.5, y: 0.7, z: 0.3 },
        palm: { x: -0.6, y: 0, z: 0.8 },
      }),
    },
  };
};
