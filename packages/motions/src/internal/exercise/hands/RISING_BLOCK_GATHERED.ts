import type { IExerciseMove } from "../IExerciseMove";
import { DRAWN_FIST } from "./DRAWN_FIST";
import { bothFistsAt } from "./bothFistsAt";

/** The rising block's gather: the working fist at the hip, the other arm up ahead. */
export const RISING_BLOCK_GATHERED: IExerciseMove.Places = bothFistsAt(
  () => DRAWN_FIST,
  {
    from: { region: "forehead" },
    out: -0.2,
    ahead: 0.7,
    up: 0.2,
    fingers: { x: -0.6, y: 0.8, z: 0 },
    palm: { x: 0, y: 0, z: 1 },
  },
);
