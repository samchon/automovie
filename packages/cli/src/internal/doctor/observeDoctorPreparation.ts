import type {
  IAutoMovieMotionError,
  IAutoMoviePreparationHost,
} from "@automovie/interface";

import type { IPreparationReport } from "./IPreparationReport";

/**
 * Report each placement and group inherited errors with the original action.
 * A nested placement's work belongs to its own performer in the totals.
 */
export function observeDoctorPreparation(
  write: (line: string) => void,
): IPreparationReport {
  const nested: number[] = [];
  const totals: Map<string, number> = new Map();
  const findings: Map<string, IAutoMovieMotionError[]> = new Map();
  function observe(event: IAutoMoviePreparationHost.IEvent): void {
    if (event.type === "findings") {
      for (const error of event.errors) {
        const root: IAutoMovieMotionError.IDroppedAction = error.causedBy ?? error;
        const key: string = JSON.stringify([root.performer, root.act, root.instance]);
        const group: IAutoMovieMotionError[] | undefined = findings.get(key);
        if (group === undefined) findings.set(key, [error]);
        else group.push(error);
      }
    } else if (event.type === "action") {
      const { performer, act, milliseconds }: IAutoMoviePreparationHost.IAction = event;
      if (milliseconds === undefined) {
        nested.push(0);
        return;
      }
      const own: number = milliseconds - (nested.pop() ?? 0);
      if (nested.length > 0) nested[nested.length - 1]! += milliseconds;
      totals.set(performer, (totals.get(performer) ?? 0) + own);
      write(`action ${performer} ${act} ${milliseconds.toFixed(1)} ms${milliseconds > 200 ? " SLOW" : ""}`);
    }
  }
  function finish(): boolean {
    for (const [performer, milliseconds] of totals)
      write(`performer ${performer} ${milliseconds.toFixed(1)} ms exclusive placement`);
    let success: boolean = true;
    for (const [key, group] of findings) {
      write(`motion ${key}`);
      for (const error of group.sort((a: IAutoMovieMotionError, b: IAutoMovieMotionError): number =>
        Number(a.causedBy !== undefined) - Number(b.causedBy !== undefined))) {
        if (error.severity === "error") success = false;
        write(`  ${error.causedBy === undefined ? "root" : "cascade"} ${error.severity} ${error.performer} ${error.act} #${error.instance} ${error.path} ${error.reason} ${error.fix}`);
      }
    }
    return success;
  }
  return { observe, finish };
}
