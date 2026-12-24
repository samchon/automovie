import type { ILevelGroup } from "./ILevelGroup";
import type { IMassSize } from "./IMassSize";

/** Tell how long and how fast the movement of a group is. */
export function sizeMassGroup({ phases, start, gravity }: Pick<ILevelGroup, "phases" | "start" | "gravity">): IMassSize {
  const longest: number = Math.max(...phases.map(({ source: { interval } }) => interval.end - interval.start));
  const lever: number = Math.max(0, ...phases.flatMap(({ contacts }) => contacts.flatMap(({ corners }) =>
    corners.map(({ y }) => Math.abs(start.centre.y - y)))));
  const length: number = lever || gravity * longest * longest || 1;
  return { length, time: gravity > 0 ? Math.sqrt(length / gravity) : longest };
}
