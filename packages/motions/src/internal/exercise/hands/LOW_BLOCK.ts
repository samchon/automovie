import type { IExerciseMove } from "../IExerciseMove";
import { bothFistsAt } from "./bothFistsAt";
import { DRAWN_FIST } from "./DRAWN_FIST";

/** The low block: the forearm swept down over the front thigh, the other fist at the hip. */
export const LOW_BLOCK: IExerciseMove.Places = bothFistsAt(() => ({
  from: { side: "hip" }, out: 0.1, ahead: 1.1, up: -0.1,
  fingers: { x: 0, y: -0.7, z: 0.7 }, palm: { x: 0, y: -0.7, z: -0.7 },
}), DRAWN_FIST);
