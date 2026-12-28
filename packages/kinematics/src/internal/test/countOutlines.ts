import { watchHost } from "./watchHost";

/**
 * Run an act and count the outlines of support regions that it traced and the ones that it traced with their proofs.
 *
 * A trace keeps what it found along each direction in a `Map` by the text of the direction, and begins with the one
 * along X. Only a region with its proofs then reduces its sides to the least load that they bound, from no bound at
 * all. The test of this function holds both to the outlines of physics.
 */
export function countOutlines<Answer>(act: () => Answer): countOutlines.ICounted<Answer> {
  const { value: { value, calls: kept }, calls: reduced } = watchHost(Array.prototype, "reduce", () =>
    watchHost(Map.prototype, "set", act));
  return {
    value,
    outlines: kept.filter(([key]) => key === "1,0").length,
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
