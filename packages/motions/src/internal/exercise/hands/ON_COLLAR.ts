import type { IExerciseMove } from "../IExerciseMove";
import { bothHandsAt } from "./bothHandsAt";

/** Hands under a bar that lies across the front of the shoulders, the elbows ahead. */
export const ON_COLLAR: IExerciseMove.Places = bothHandsAt("grip", () => ({
  from: { side: "shoulder" },
  out: 0.1,
  up: 0.15,
  ahead: 0.35,
  fingers: { x: 0, y: 0.3, z: -1 },
  palm: { x: 0, y: 1, z: 0.3 },
}));
