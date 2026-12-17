import type { IHumanArmTrajectoryLimitsRead } from "./IHumanArmTrajectoryLimitsRead";

/** Identify the failing point in a multi-point grip at the displayed instant. */
export function describeHumanArmTaskPoint(
  limit: IHumanArmTrajectoryLimitsRead,
  time: number,
): string {
  const name: string = limit.index === undefined
    ? "skin"
    : `limits[${limit.index}]`;
  return `a task point ${limit.distance.toFixed(1)} mm off its asked place at ${time.toFixed(3)} s (${name}, shown ${JSON.stringify(limit.contact)}, asked ${JSON.stringify(limit.point)} m)`;
}
