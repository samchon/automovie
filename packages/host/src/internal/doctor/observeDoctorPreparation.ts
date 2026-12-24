import type { IAutoMoviePreparationHost, IAutoMovieStagingAddress } from "@automovie/interface";

import type { IPreparationReport } from "./IPreparationReport";
import { reportMotionFindings } from "./reportMotionFindings";

/**
 * Report each preparation when it ends, and at the end the time each one took
 * itself.
 *
 * A preparation that runs inside another one is timed on its own. Its time is
 * taken from the one around it, so all own times add up to the time of the
 * outermost ones. No line is marked unless the caller gives a budget. The work on a
 * staging is named by the staging, the path of its statement and the part of the work.
 *
 * @param write Receives each line.
 * @param budget Milliseconds of own time above which a line is marked.
 */
export function observeDoctorPreparation(
  write: (line: string) => void,
  budget?: number,
): IPreparationReport {
  interface IOpen {
    readonly name: string;
    /** Time of the preparations directly inside this one. */
    inner: number;
  }
  const open: IOpen[] = [];
  const totals: Map<string, number> = new Map();
  const findings: IAutoMoviePreparationHost.IFindings[] = [];
  function observe(event: IAutoMoviePreparationHost.IEvent): void {
    if (event.type === "findings") {
      findings.push(event);
    } else if (event.type !== "stage") {
      const name: string = event.type === "action"
        ? `${event.performer} ${event.act}`
        : [event.staging, ...(event.address === null ? [] : [describeAddress(event.address)]), event.part].join(" ");
      if (event.milliseconds === undefined) {
        open.push({ name, inner: 0 });
        return;
      }
      const closed: IOpen | undefined = open.pop();
      if (closed?.name !== name)
        throw new Error(
          `The preparation ${name} ended while ${closed?.name ?? "none"} was open`,
        );
      const outer: IOpen | undefined = open.at(-1);
      if (outer !== undefined) outer.inner += event.milliseconds;
      totals.set(
        name,
        (totals.get(name) ?? 0) + event.milliseconds - closed.inner,
      );
      write(`prepared ${name} ${event.milliseconds.toFixed(1)} ms`);
    }
  }
  function finish(): boolean {
    const rows: [string, number][] = [...totals].sort(
      ([a, x]: [string, number], [b, y]: [string, number]): number =>
        y - x || (a < b ? -1 : 1),
    );
    const whole: number = rows.reduce(
      (sum: number, [, own]: [string, number]): number => sum + own,
      0,
    );
    if (rows.length !== 0)
      write(
        `own time of each preparation, ${whole.toFixed(1)} ms in all${budget === undefined ? "" : `, budget ${budget} ms`}`,
      );
    for (const [name, own] of rows)
      write(
        `  ${own.toFixed(1)} ms ${(whole === 0 ? 0 : (own / whole) * 100).toFixed(1)}% ${name}${budget !== undefined && own > budget ? " OVER BUDGET" : ""}`,
      );
    let success: boolean = true;
    for (const event of findings)
      if (!reportMotionFindings(event.errors, write)) success = false;
    return success;
  }
  return { observe, finish };
}

/** A statement by its path and, inside cycles, the pass of each. */
function describeAddress({ path, passes }: IAutoMovieStagingAddress): string {
  return path.join("/") + (passes.length === 0 ? "" : `#${passes.join(".")}`);
}
