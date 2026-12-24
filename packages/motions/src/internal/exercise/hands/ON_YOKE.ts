import type { IExerciseMove } from "../IExerciseMove";
import { bothHandsAt } from "./bothHandsAt";

/** Hands round a bar that lies on the shoulders behind the neck. */
export const ON_YOKE: IExerciseMove.Places = bothHandsAt("grip", () => ({
  from: { region: "yoke" },
  out: 1.35,
  fingers: { x: 0, y: 1, z: 0 },
  palm: { x: 0, y: 0, z: 1 },
}));
