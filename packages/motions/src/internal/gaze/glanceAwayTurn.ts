import type { GlanceAversion } from "./GlanceAversion";

/** The unit turn, left and up, of a look away. */
export function glanceAwayTurn(
  direction: GlanceAversion,
  side: number,
): readonly [number, number] {
  switch (direction) {
    case "right":
      return [-1, 0];
    case "left":
      return [1, 0];
    case "down":
      return [0, -1];
    case "up":
      return [0, 1];
    case "diagonal":
      return [side * Math.SQRT1_2, -Math.SQRT1_2];
  }
}
