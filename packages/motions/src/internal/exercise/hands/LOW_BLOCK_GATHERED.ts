import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { sided } from "../../social-act/sided";
import type { IExerciseMove } from "../IExerciseMove";
import { bothFistsAt } from "./bothFistsAt";

/** The low block's gather: the working fist at the other shoulder, the other arm low ahead. */
export const LOW_BLOCK_GATHERED: IExerciseMove.Places = bothFistsAt(
  (side) => ({
    from: { region: sided("shoulder", AutoMovieMotionHumanSide.other(side)) },
    ahead: 0.35,
    up: 0.15,
    fingers: { x: -0.4, y: 0.9, z: 0 },
    palm: { x: 0, y: 0.2, z: -1 },
  }),
  {
    from: { side: "hip" },
    out: -0.6,
    ahead: 1.1,
    up: 0.1,
    fingers: { x: 0, y: -0.6, z: 0.8 },
    palm: { x: 0, y: -0.8, z: -0.6 },
  },
);
