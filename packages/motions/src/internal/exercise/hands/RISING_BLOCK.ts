import type { IExerciseMove } from "../IExerciseMove";
import { DRAWN_FIST } from "./DRAWN_FIST";
import { bothFistsAt } from "./bothFistsAt";

/** The rising block: the forearm slants over and ahead of the forehead, the palm outward. */
export const RISING_BLOCK: IExerciseMove.Places = bothFistsAt(
  () => ({
    from: { region: "forehead" },
    out: -0.35,
    ahead: 0.55,
    up: 0.45,
    fingers: { x: -0.8, y: 0.6, z: 0 },
    palm: { x: 0, y: 0, z: 1 },
  }),
  DRAWN_FIST,
);
