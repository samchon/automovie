import type { IDetailForm } from "../detail-forms/IDetailForm";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
/** Places up a hull's side from its lower to its upper edge, each with how far it stands out in metres. */
type Strakes = readonly (readonly [up: IDetailForm.Length<never>, out: number])[];

/** A seam between two planks. */
const seam = (up: number): Strakes => [
  [difference<never>(up, 0.008), 0],
  [up, -0.008],
  [sum<never>(up, 0.008), 0],
];

/**
 * The sides of a ship over the water. Planks lie under a wale and a covering board, or welded
 * plates under a rubbing bar. Design choices.
 */
export const HULL_STRAKES: Readonly<Record<"wood" | "steel", Strakes>> = {
  wood: [
    [0, 0],
    ...seam(0.13),
    ...seam(0.26),
    ...seam(0.39),
    [0.48, 0],
    [0.5, 0.035],
    [0.6, 0.035],
    [0.62, 0],
    ...seam(0.76),
    [0.9, 0],
    [0.91, -0.015],
    [0.935, -0.015],
    [0.945, 0.005],
    [1, 0.005],
  ],
  steel: [
    [0, 0],
    [0.49, 0],
    [0.5, 0.008],
    [0.52, 0.008],
    [0.53, 0],
    [0.8, 0],
    [0.82, 0.05],
    [0.9, 0.05],
    [0.92, 0],
    [1, 0],
  ],
};
