import { watchHost } from "./watchHost";

/**
 * Run an act and count the outlines of support regions that it traced and the ones that it traced with their proofs.
 *
 * A trace first records the direction (1, 0) and its reach in three parallel arrays.
 * A hull obtained without a search does none of that. Only a region with its proofs
 * reduces its sides to the least load that they bound, starting from infinity.
 */
export function countOutlines<Answer>(act: () => Answer): countOutlines.ICounted<Answer> {
  const { value: { value, calls: kept }, calls: reduced } = watchHost(Array.prototype, "reduce", () =>
    watchHost(Array.prototype, "push", act));
  return {
    value,
    outlines: kept.filter(([reach], i) =>
      kept[i - 2]?.[0] === 1 && kept[i - 1]?.[0] === 0 &&
      typeof reach === "object" && reach !== null &&
      "excess" in reach && "open" in reach && "held" in reach,
    ).length,
    proved: reduced.filter(([, first]) => first === Infinity).length,
  };
}

export namespace countOutlines {
  /** What an act answered and traced. */
  export interface ICounted<Answer> {
    /** What the act returned. */
    readonly value: Answer;

    /** The outlines that it traced, with proofs or without. */
    readonly outlines: number;

    /** The outlines among them that came with the proof and the contact forces of each side. */
    readonly proved: number;
  }
}
