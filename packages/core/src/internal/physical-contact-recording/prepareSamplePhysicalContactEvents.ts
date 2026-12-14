import type { IAutoMovieContactReceipt } from "@automovie/interface";

import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import {
  contactReceiptFault,
} from "../physical-simulation/contactReceiptFault";

export function prepareSamplePhysicalContactEvents(
  receipt: IAutoMovieContactReceipt,
): (t?: number) => IAutoMovieContactReceipt[] {
  const fault: ReturnType<typeof contactReceiptFault> =
    contactReceiptFault(receipt);
  const snapshot: IAutoMovieContactReceipt | undefined =
    fault === null ? structuredClone(receipt) : undefined;
  const completed: readonly IAutoMovieContactReceipt[] =
    snapshot === undefined
      ? []
      : snapshot.samples === undefined || snapshot.source === "geometric"
        ? [snapshot]
        : snapshot.samples.map(
            (sample): IAutoMovieContactReceipt => ({
              ...snapshot,
              ...sample,
              end: sample.start,
              samples: undefined,
            }),
          );
  const after: (t: number) => number =
    prepareFirstAfter(
      completed.length,
      (index: number): number => completed[index]!.start,
    );
  return (t: number = Infinity): IAutoMovieContactReceipt[] => {
  /*
   * Admit a contact receipt and return completed measurements no later than the
   * nonnegative film second. The default Infinity reads the whole valid episode.
   * Geometric events carry no solved impulse or completed solver samples. A
   * malformed receipt or cutoff throws before the caller receives any events.
   */
    if (t < 0) throw new Error("Invalid causal contact event");
    switch (fault) {
      case "identity":
        throw new Error("Invalid contact event identity");
      case "episode":
        throw new Error("Invalid causal contact event");
      case "geometric-impulse":
      case "geometric-samples":
        throw new Error("Geometric contact cannot assert solved impulses");
      case "solver-impulse":
        throw new Error("Invalid solver contact impulse");
      case "sample":
        throw new Error("Invalid completed contact sample");
      case null:
        break;
    }

    return structuredClone(completed.slice(0, after(t)));
  };
}
