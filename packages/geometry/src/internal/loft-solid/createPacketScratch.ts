import type { ILoftExactWitness } from "./ILoftExactWitness";

interface IPacketScratch {
  readonly xs: Float64Array;
  readonly ys: Float64Array;
  readonly zs: Float64Array;
  readonly limits: Float64Array;
  readonly ceilings: Float64Array;
  readonly reaches: Float64Array;
  readonly hints: Float64Array;
  readonly stack: Int32Array;
  readonly least: Float64Array;
  readonly hit: Float64Array;
  readonly shared: Float64Array;
  readonly winners: (ILoftExactWitness | undefined)[];
}

/** Allocate lane storage once for a batch of packets. */
export function createPacketScratch(capacity: number): IPacketScratch {
  return {
    xs: new Float64Array(capacity),
    ys: new Float64Array(capacity),
    zs: new Float64Array(capacity),
    limits: new Float64Array(capacity),
    ceilings: new Float64Array(capacity),
    reaches: new Float64Array(capacity),
    hints: new Float64Array(capacity),
    stack: new Int32Array(256),
    least: new Float64Array(256),
    hit: new Float64Array(3),
    shared: new Float64Array(3),
    winners: [],
  };
}
