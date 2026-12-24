import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigCouplingLatch,
  IAutoMovieRigCouplingLoop,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingTable,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { DIRECTION_NAMES } from "./DIRECTION_NAMES";
import type { IReadingRemedy } from "./IReadingRemedy";
import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkCoordinateRings } from "./checkCoordinateRings";
import { checkRange } from "./checkRange";
import { checkRigHold } from "./checkRigHold";
import { checkRising } from "./checkRising";
import { findRigCoordinate } from "./findRigCoordinate";
import { findRigCoordinates } from "./findRigCoordinates";
import { readRigFrame } from "./readRigFrame";

/** Find what all couplings name and test that some pose can meet each of them. */
export function readRigCouplings(layout: IRigLayout, report: IReadingReport): readonly IAutoMovieResolvedRig.ICoupling[] {
  const { rig, coordinates } = layout;
  const leaders: number[] = coordinates.map((): number => -1);
  const tables: number[] = coordinates.map((): number => -1);
  const couplings: readonly IAutoMovieResolvedRig.ICoupling[] = (rig.couplings ?? []).flatMap((coupling, index: number): readonly IAutoMovieResolvedRig.ICoupling[] => {
    const segments: ReadingPath = ["couplings", index];
    const read: IAutoMovieResolvedRig.ICoupling | null =
      coupling.type === "sum" ? readSum(coupling, segments)
      : coupling.type === "table" ? readTable(coupling, segments, index)
      : coupling.type === "loop" ? readLoop(coupling, segments)
      : readLatch(coupling, segments);
    return read ? [read] : [];
  });
  checkCoordinateRings(layout, report, leaders, (follower: number): ReadingPath => ["couplings", tables[follower]!, "leader"], "their value");
  return couplings;

  function readSum({ terms, range, holds }: IAutoMovieRigCouplingSum, segments: ReadingPath): IAutoMovieResolvedRig.ISum | null {
    const before: number = report.errors.length;
    const found: number[] = [];
    const factors: number[] = [];
    let [low, high] = [0, 0];
    checkRange(report, [...segments, "range"], range);
    terms.forEach(({ coordinate, factor }, term: number): void => {
      const place: ReadingPath = [...segments, "terms", term];
      if (factor === 0) refuse("range", [...place, "factor"], factor, "A factor that is not 0", "The term says nothing.", "Remove the term.", false, { at: place });
      for (const number of findRigCoordinates(layout, report, [...place, "coordinate"], coordinate) ?? []) {
        if (found.includes(number)) refuse("duplicate", [...place, "coordinate"], coordinate.of, "Each coordinate once", `"${coordinate.of}" stands in the sum already.`, "Add up both factors.");
        const { least, most }: IAutoMovieResolvedCoordinate = coordinates[number]!;
        found.push(number);
        factors.push(factor);
        low += factor * (factor > 0 ? least : most);
        high += factor * (factor > 0 ? most : least);
      }
    });
    const held: number | null = holds === undefined ? null : findRigCoordinate(layout, report, [...segments, "holds"], holds);
    if (held !== null && found.includes(held) === false)
      refuse("reference", [...segments, "holds"], holds!.of, "A coordinate of the sum", `"${holds!.of}" is no term of the sum, so the sum bears nothing of it.`, "Name one of the terms.");
    if (report.errors.length > before) return null;
    if (low > range.most || high < range.least)
      refuse("conflict", [...segments, "range"], [range.least, range.most], `A range that meets the possible sums from ${low} to ${high}`, "No pose reaches the range of the sum.", "Widen the range of the sum or those of its coordinates.");
    return { type: "sum", coordinates: Int32Array.from(found), factors: Float64Array.from(factors), least: range.least, most: range.most, ...(held === null ? {} : { holds: held }) };
  }

  function readTable({ leader, follower, rows, holds }: IAutoMovieRigCouplingTable, segments: ReadingPath, index: number): IAutoMovieResolvedRig.ITable | null {
    const rising: boolean = checkRising(report, [...segments, "rows"], "leader", rows.map((row): number => row.leader), 2);
    const first: number | null = findRigCoordinate(layout, report, [...segments, "leader"], leader);
    const second: number | null = findRigCoordinate(layout, report, [...segments, "follower"], follower);
    if (first === null || second === null) return null;
    if (tables[second]! >= 0)
      refuse("duplicate", [...segments, "follower"], follower.of, "One table for each follower", `couplings.${tables[second]!} already gives "${follower.of}".`, "Remove one of both tables.");
    else [leaders[second], tables[second]] = [first, index];
    if (rising === false) return null;
    const [from, to] = [coordinates[first]!, coordinates[second]!];
    if (rows[0]!.leader > from.least || rows[rows.length - 1]!.leader < from.most)
      refuse("range", [...segments, "rows"], [rows[0]!.leader, rows[rows.length - 1]!.leader], `Rows from ${from.least} to ${from.most}, the range of the leader`, "The table does not cover its leader.", "Add the missing rows, or narrow the leader's range.");
    const values: readonly number[] = rows.map((row): number => row.follower);
    if (Math.min(...values) > to.most || Math.max(...values) < to.least)
      refuse("conflict", [...segments, "rows"], [Math.min(...values), Math.max(...values)], `Values that meet the follower's range from ${to.least} to ${to.most}`, "No value of the table can be taken.", "Widen the follower's range or correct the rows.");
    return { type: "table", leader: first, follower: second, rows: Float64Array.from(rows.flatMap((row): readonly number[] => [row.leader, row.follower])), ...(holds === undefined ? {} : { holds }) };
  }

  function readLoop({ a, b, hold }: IAutoMovieRigCouplingLoop, segments: ReadingPath): IAutoMovieResolvedRig.ILoop | null {
    const [first, second] = [readRigFrame(layout, report, [...segments, "a"], a), readRigFrame(layout, report, [...segments, "b"], b)];
    if (first && second && first.link === second.link)
      refuse("reference", [...segments, "b"], b, "A frame on another link than a", `"${a}" and "${b}" stand on one link and cannot move apart.`, "Name the frame on the other branch.");
    checkRigHold(report, [...segments, "hold"], hold, false);
    if (DIRECTION_NAMES.every((name): boolean => hold[name]?.type === "open"))
      refuse("missing", [...segments, "hold"], null, "One direction at least that is not open", "The loop holds nothing.", "Hold a direction, or remove the loop.");
    return first && second && { type: "loop", a: first, b: second, hold };
  }

  function readLatch({ locked, by, free }: IAutoMovieRigCouplingLatch, segments: ReadingPath): IAutoMovieResolvedRig.ILatch | null {
    const first: number | null = findRigCoordinate(layout, report, [...segments, "locked"], locked);
    const second: number | null = findRigCoordinate(layout, report, [...segments, "by"], by);
    const sound: boolean = checkRange(report, [...segments, "free"], free);
    if (first === null || second === null) return null;
    if (first === second) refuse("range", [...segments, "by"], by.of, "Another coordinate than the locked one", `"${by.of}" would have to move to free itself.`, "Name the coordinate that frees it.");
    const range: IAutoMovieRigRange = coordinates[second]!;
    if (sound && (free.least > range.most || free.most < range.least))
      refuse("range", [...segments, "free"], [free.least, free.most], `A range that meets that of "${by.of}" from ${range.least} to ${range.most}`, `"${locked.of}" can never move.`, "Widen the range, or lock the coordinate by equal bounds.", true);
    return { type: "latch", locked: first, by: second, least: free.least, most: free.most };
  }

  function refuse(kind: "range" | "reference" | "duplicate" | "conflict" | "missing", segments: ReadingPath, value: number | string | null | readonly number[], expected: string, reason: string, fix: string, warning: boolean = false, remedy?: IReadingRemedy): void {
    addFinding(report, { kind, segments, value, expected, reason, fix, warning, ...(remedy === undefined ? {} : { remedy }) });
  }
}
