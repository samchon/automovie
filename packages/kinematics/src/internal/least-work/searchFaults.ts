import type { AutoMovieCompilerSide } from "@automovie/interface";

import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { IMovementPart } from "./IMovementPart";
import type { ISampled } from "./ISampled";
import { fillCells } from "./fillCells";
import { joinFaults } from "./joinFaults";

/**
 * Find where something that is asked does not hold.
 *
 * It is read at both ends of each part, in the middle and at every step of the pictures between
 * them. Where a time tolerance is stated, narrow each change of verdict to that time.
 * A fault reaches from the last reading that holds before it to the first one behind it.
 * What comes and goes between two readings is not seen.
 *
 * Where something is missing the search goes on with the next part, and what was found is
 * kept.
 */
export function searchFaults({ parts, side, read, time }: ISearch): IFaults {
  const faults: IFault[] = [];
  let missing: string | null = null;
  for (const part of parts) {
    const { start, end, still } = part;
    const samples: ISampled[] = [];
    for (const second of still ? new Set([start, end]) : seenSeconds(part, [])) {
      const found: ISampled | string = read(
        second,
        start === end ? side : second < end ? "right" : "left",
      );
      if (typeof found === "string") {
        missing ??= found;
        break;
      }
      const previous: ISampled | undefined = samples.at(-1);
      if (!still && time !== undefined && previous !== undefined &&
          (previous.weight > 1) !== (found.weight > 1)) {
        let left: ISampled = previous;
        let right: ISampled = found;
        const between: ISampled[] = [];
        while (right.second - left.second > time) {
          const middle: number = (left.second + right.second) / 2;
          if (middle === left.second || middle === right.second) break;
          const at: ISampled | string = read(middle, "right");
          if (typeof at === "string") {
            missing ??= at;
            break;
          }
          between.push(at);
          if ((at.weight > 1) === (left.weight > 1)) left = at;
          else right = at;
        }
        samples.push(...between.sort((a, b) => a.second - b.second));
      }
      samples.push(found);
      if (found.rows.length === 0) break;
    }
    faults.push(...gatherFaults(samples));
  }
  return { faults: joinFaults(faults), missing, sampled: true };
}

/** Make one fault of all readings that follow each other and do not hold. */
function gatherFaults(samples: readonly ISampled[]): readonly IFault[] {
  const faults: IFault[] = [];
  for (let index: number = 0; index < samples.length; ++index) {
    if (samples[index]!.weight <= 1) continue;
    const from: number = Math.max(index - 1, 0);
    while (index < samples.length && samples[index]!.weight > 1) ++index;
    const run: readonly ISampled[] = samples.slice(from, index + 1);
    const { remains, second, weight, worst } = run.reduce((a, b) =>
      b.weight > a.weight ? b : a,
    );
    const interval = { start: run[0]!.second, end: run.at(-1)!.second };
    let at: number = 0;
    faults.push({
      interval,
      worst: second,
      remains: { value: remains, unit: worst!.unit },
      weight,
      // A cell has the greatest miss at its borders and between them.
      cells: fillCells(interval, (begin, end): number => {
        while (at + 1 < run.length && run[at + 1]!.second <= begin) ++at;
        let most: number = 0;
        for (let one: number = at; one < run.length && (one === at || run[one]!.second <= end); ++one)
          most = Math.max(most, run[one]!.weight);
        return most;
      }),
    });
  }
  return faults;
}

/** What is searched. */
interface ISearch {
  /** The parts of the time, rising. One second alone is only read. */
  readonly parts: readonly IMovementPart[];

  /** Side from which one second alone is read. */
  readonly side: AutoMovieCompilerSide;

  /** Greatest separation of the readings bracketing a changed verdict, seconds. */
  readonly time?: number;

  /** Read what is asked at a second, or say what is missing. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => ISampled | string;
}
