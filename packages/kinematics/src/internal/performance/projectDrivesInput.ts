import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";

const DRIVE_PARTS: ReadonlySet<string> = new Set([
  "drive", "gripDrive", "gripDriveTool", "handDriveHeld", "handFasten", "handSeparatingZip", "withdraw", "custodyBend",
]);

/**
 * Project only the score and drive actions plus prop declarations from a snapshot
 * so edits to non-drive performers backdate `motion.drives`.
 */
export function projectDrivesInput(
  snapshot: IPerformanceSnapshot,
): projectDrivesInput.ISlice {
  const actions: IHumanAction[] = [];
  for (const action of snapshot.timing.humans ?? []) {
    if (action.score || action.parts.some((part) => DRIVE_PARTS.has(part.type)))
      actions.push(action);
  }
  const hasDrives = actions.length > 0
    || snapshot.props.some((prop) => prop.travels !== undefined && Object.keys(prop.travels).length > 0);
  return {
    selection: snapshot.selection,
    props: snapshot.props,
    actions,
    ...(hasDrives ? { interval: snapshot.timing.interval } : {}),
  };
}

export namespace projectDrivesInput {
  export interface ISlice {
    readonly selection: IPerformanceSnapshot["selection"];
    readonly props: IPerformanceSnapshot["props"];
    readonly actions: readonly IHumanAction[];
    readonly interval?: IPerformanceSnapshot["timing"]["interval"];
  }
}
