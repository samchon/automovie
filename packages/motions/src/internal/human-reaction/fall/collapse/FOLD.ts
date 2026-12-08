/**
 * The in-place fold at the knees' landing and at rest, degrees: the hips'
 * and knees' flexion and the trunk's forward pitch over them (provisional
 * stage readings).
 */
export const FOLD: Readonly<Record<"knees" | "down", { hip: number; knee: number; pitch: number }>> =
  {
    knees: { hip: 95, knee: 130, pitch: 30 },
    down: { hip: 95, knee: 135, pitch: 25 },
  };
