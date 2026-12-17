import type { IAutoMoviePreparationHost } from "@automovie/interface";

import type { IPreparationReport } from "./IPreparationReport";
import { reportMotionFindings } from "./reportMotionFindings";

/**
 * Report each placement and group inherited errors with the original action.
 * A nested placement's work belongs to its own performer in the totals.
 */
export function observeDoctorPreparation(
  write: (line: string) => void,
): IPreparationReport {
  const nested: number[] = [];
  const totals: Map<string, number> = new Map();
  const findings: IAutoMoviePreparationHost.IFindings[] = [];
  function observe(event: IAutoMoviePreparationHost.IEvent): void {
    if (event.type === "findings") {
      findings.push(event);
    } else if (event.type === "action") {
      const { performer, act, milliseconds }: IAutoMoviePreparationHost.IAction = event;
      if (milliseconds === undefined) {
        nested.push(0);
        return;
      }
      const own: number = milliseconds - (nested.pop() ?? 0);
      if (nested.length > 0) nested[nested.length - 1]! += milliseconds;
      totals.set(performer, (totals.get(performer) ?? 0) + own);
      write(
        `action ${performer} ${act} ${milliseconds.toFixed(1)} ms${milliseconds > 200 ? " SLOW" : ""}`,
      );
    }
  }
  function finish(): boolean {
    for (const [performer, milliseconds] of totals)
      write(`performer ${performer} ${milliseconds.toFixed(1)} ms exclusive placement`);
    let success: boolean = true;
    for (const event of findings)
      if (!reportMotionFindings(event.errors, write)) success = false;
    return success;
  }
  return { observe, finish };
}
