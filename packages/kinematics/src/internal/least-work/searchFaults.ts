import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { ISampled } from "./ISampled";
import { fillCells } from "./fillCells";
import { joinCells } from "./joinCells";
import { joinFaults } from "./joinFaults";
import { readCells } from "./readCells";

/**
 * Find where something that is asked does not hold.
 *
 * A part holds when a bound over the whole part says so. Else it is halved, by reading the
 * movement and never by a solve. It ends when both ends and the middle are at fault, and
 * when the part is no longer than the shortest one, so the seconds at which a fault begins
 * and ends are found to that. Where none of the three is at fault it also ends when the
 * bound reaches beyond them by less than a tenth of the tolerance. What is not shown to
 * hold then counts as a fault, so an error can cost a solve and never hides a miss.
 *
 * A fault is read once more at each border of its cells. What a bound could not decide counts
 * there with that bound.
 *
 * Where something is missing the search goes on behind it, and what was found is kept.
 */
export function searchFaults(
  { seconds, shortest, side, read, enclose }: ISearch,
): IFaults {
  const faults: IFault[] = [];
  let missing: string | null = null;
  const take = <Value>(found: Value | string): Value | null => {
    if (typeof found !== "string") return found;
    missing ??= found;
    return null;
  };
  /** @param slack Count of tolerances by which the bound reaches beyond the readings, where it could not decide. */
  const blame = (samples: readonly ISampled[], slack: number = 0): void => {
    const { worst, remains, weight, second } = samples.reduce(
      (a: ISampled, b: ISampled): ISampled => (b.weight > a.weight ? b : a),
    );
    const interval: IAutoMovieMotionInterval = {
      start: samples[0]!.second,
      end: samples.at(-1)!.second,
    };
    if (worst !== null)
      faults.push({
        interval,
        worst: second,
        remains: { value: remains, unit: worst.unit },
        weight,
        cells: fillCells(interval, (): number => (slack > 0 ? weight + slack : 0)),
      });
  };
  const search = (first: ISampled, last: ISampled): void => {
    const found: IEnclosed | null = take(enclose(first, last));
    if (found === null || found.holds) return;
    const middle: ISampled | null = take(
      read((first.second + last.second) / 2, "right"),
    );
    if (middle === null) return;
    const three: readonly ISampled[] = [first, middle, last];
    const wrong: number = three.filter(
      ({ weight }): boolean => weight > 1,
    ).length;
    const ends: boolean = last.second - first.second <= shortest ||
      (wrong === 0 &&
      found.slack <= SHARE);
    if (ends || wrong === 3) return blame(three, wrong === 0 ? found.slack : 0);
    search(first, middle);
    search(middle, last);
  };

  const weigh = (fault: IFault): IFault => {
    const cells = readCells(fault, (second: number): number => {
      const seen: ISampled | string = read(
        second,
        second < fault.interval.end ? "right" : "left",
      );
      return typeof seen === "string" ? 0 : seen.weight;
    });
    return { ...fault, cells: joinCells(fault.cells, cells) };
  };

  if (seconds.length === 1 || seconds[0] === seconds.at(-1)) {
    const only: ISampled | null = take(read(seconds[0]!, side));
    if (only !== null && only.weight > 1) blame([only]);
    return { faults: faults.map(weigh), missing };
  }
  for (let index: number = 1; index < seconds.length; ++index) {
    const first: ISampled | null = take(read(seconds[index - 1]!, "right"));
    const last: ISampled | null = first === null
      ? null
      : take(read(seconds[index]!, "left"));
    if (first !== null && last !== null && first.rows.length > 0)
      search(first, last);
  }
  return { faults: joinFaults(faults).map(weigh), missing };
}

/** Share of a tolerance by which a bound may reach beyond what was read, where a time without a proof counts as a fault. */
const SHARE: number = 0.1;

/** What is searched. */
interface ISearch {
  /**
   * Seconds at which the time is cut, rising, both ends included. Between two of them the
   * movement is smooth. One second alone is only read.
   */
  readonly seconds: readonly number[];

  /** Length below which a part is not cut any more, seconds. */
  readonly shortest: number;

  /** Side from which one second alone is read. */
  readonly side: AutoMovieCompilerSide;

  /** Read what is asked at a second, or say what is missing. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => ISampled | string;

  /** Bound it between two seconds at which it was read, or say what is missing. */
  readonly enclose: (first: ISampled, last: ISampled) => IEnclosed | string;
}
