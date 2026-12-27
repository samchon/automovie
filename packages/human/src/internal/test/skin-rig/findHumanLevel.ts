/** Levels that are tried from end to end. On a shank they lie about 7 mm apart. */
const STEPS: number = 48;
/** Levels that are tried between both neighbours of the best one, because a height is asked for to 2 mm. */
const FINER: number = 16;

/** The place between two ends where a value is greatest. */
export function findHumanLevel(from: number, to: number, value: (at: number) => number): number {
  const find = (low: number, high: number, steps: number): number => {
    let [place, most]: [number, number] = [low, -Infinity];
    for (let i: number = 0; i <= steps; ++i) {
      const at: number = low + (high - low) * i / steps;
      const now: number = value(at);
      if (now > most) [place, most] = [at, now];
    }
    return place;
  };
  const near: number = find(from, to, STEPS);
  const step: number = (to - from) / STEPS;
  return find(Math.max(from, near - step), Math.min(to, near + step), FINER);
}
