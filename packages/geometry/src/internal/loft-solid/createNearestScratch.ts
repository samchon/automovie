import type { ILoftExactWitness } from "./ILoftExactWitness";

interface INearestScratch {
  readonly stack: Int32Array;
  readonly least: Float64Array;
  readonly shared: Float64Array;
  readonly winners: (ILoftExactWitness | undefined)[];
}

/** One sequential batch owns its traversal stack and exact tie witnesses. */
export function createNearestScratch(): INearestScratch {
  return {
    stack: new Int32Array(256),
    least: new Float64Array(256),
    shared: new Float64Array(3),
    winners: [],
  };
}
