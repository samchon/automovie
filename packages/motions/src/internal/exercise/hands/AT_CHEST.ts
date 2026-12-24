import type { IExerciseMove } from "../IExerciseMove";
import { bothHandsAt } from "./bothHandsAt";

/** Both hands round one weight held upright before the breastbone. */
export const AT_CHEST: IExerciseMove.Places = bothHandsAt("grip", () => ({
  from: { region: "sternum" },
  out: 0.3,
  up: 0.1,
  ahead: 0.5,
  fingers: { x: -0.3, y: 1, z: 0.3 },
  palm: { x: -1, y: 0, z: 0 },
}));
