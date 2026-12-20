import type { IHumanSelection } from "../human-selection/IHumanSelection";

/**
 * At closure the prop still has its rest transform and the opposite arm
 * retains its entry pose. A carry stage or elapsed hold invalidates that proof.
 */
export function stationaryTake(selection: IHumanSelection) {
  if (selection.performers.length !== 1 || selection.previous.length !== 1) return;
  const { row, parts } = selection.previous[0]!;
  if (row.performer !== selection.performer || row.overlay !== null || row.entry !== 0 ||
      row.interval.end !== selection.start || parts.length !== 2 ||
      parts[0]?.type !== "entered" || parts[0].props.releaseArm || parts[1]?.type !== "gripOn") return;
  const grip = parts[1].props;
  if (!grip.take || grip.stages?.length || grip.release || grip.place || grip.target.type !== "site" ||
      !grip.target.entity || grip.arrive === "moving" || grip.back ||
      !row.instants.some(({ name, filmSecond }) => name === grip.time && filmSecond === selection.start)) return;
  return grip.side;
}
