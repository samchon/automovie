/**
 * Polynomials of a share from 0 to 1 that take a change of a value or of its rate out of a curve.
 *
 * Beside the change each runs into nothing with a rate of 0. `rises` ends at 1 and `falls` begins
 * at 1, both without a rate. `bends` ends at 1 with the rate 2 and `straightens` begins there with
 * the rate -2, so the two together turn one rate into another without passing either. `arrives` ends
 * at 0 with the rate 1 and `departs` begins there with it, for an end that keeps its value.
 */
export const EASES: Readonly<
  Record<
    "rises" | "falls" | "bends" | "straightens" | "arrives" | "departs",
    readonly [value: number, first: number, second: number, third: number]
  >
> = {
  rises: [0, 0, 3, -2],
  falls: [1, 0, -3, 2],
  bends: [0, 0, 1, 0],
  straightens: [1, -2, 1, 0],
  arrives: [0, 0, -1, 1],
  departs: [0, 1, -2, 1],
};
