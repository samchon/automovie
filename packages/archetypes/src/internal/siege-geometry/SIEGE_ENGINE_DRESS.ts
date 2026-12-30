import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { easedForm } from "../detail-forms/easedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { turnedForm } from "../detail-forms/turnedForm";

const BOARD = easedForm(0.08);

/** An iron strap round a timber. */
const STRAP = easedForm(0.2);

/** How many boards close a side of the hanging box. */
const BOARDS = 5;

/** The leather of the cradle and the edge rolled over its rim. */
const LEATHER = easedForm(0.3);
const RIM = {
  dress: easedForm(0.4),
  size: [1, 0.24, 1],
  at: [0, 0.38, 0],
} as const;

/** Strapped posts, a boarded box, a cradle with rolled rims and the irons of the release. */
export const SIEGE_ENGINE_DRESS: readonly IDetailForm.Row[] = [
  // The chamfers stop short of the foot and of the axle's bearing, which a strap holds together.
  [/^post-/, piecedForm(
    {
      dress: edgedForm("y", "x", 0.02, [[0, 0], [0.12, 0], [0.14, 0.1], [0.84, 0.1], [0.86, 0], [1, 0]]),
      size: [1, 1, 1],
    },
    { dress: STRAP, size: [1.04, [0, 0.25], 1.04], at: [0, [0.5, -0.9], 0] },
    { dress: STRAP, size: [1.04, [0, 0.25], 1.04], at: [0, [-0.5, 1.6], 0] },
  )],
  [/^counterweight$/, piecedForm(
    ...Array.from({ length: BOARDS }, (_, index) => ({
      dress: BOARD,
      size: [0.94, quotient<never>(0.97, BOARDS), 0.94],
      at: [0, difference<never>(quotient<never>(sum<never>(index, 0.5), BOARDS), 0.5), 0],
    } as const)),
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => ({
      dress: STRAP, size: [0.09, 1, 0.09], at: [scaled<never>(0.455, x!), 0, scaled<never>(0.455, z!)],
    } as const)),
    ...[-0.32, 0.32].map((y) => ({ dress: STRAP, size: [0.99, 0.06, 0.99], at: [0, y, 0] } as const)),
  )],
  [/^pouch$/, LEATHER],
  [/^pouch-(left|right)$/, piecedForm({ dress: LEATHER, size: [0.7, 0.9, 1], at: [0, -0.05, 0] }, RIM)],
  [/^pouch-back$/, piecedForm({ dress: LEATHER, size: [1, 0.9, 0.7], at: [0, -0.05, 0] }, RIM)],
  [/^release-bed-/, easedForm(0.1)],
  [/^release-carriage$/, ROUND_DRESSES.bar],
  // A rod with a round nose and a groove behind it.
  [/^release-pin$/, turnedForm([
    [0, 0], [0.4, 0, 0.08], [0.76, 0, 0.35], [0.95, 0, 0.7], [1, 0, 1], [1, 0.86], [0.84, 0.88], [0.84, 0.92],
    [1, 0.94], [1, 1, -0.15], [0.85, 1], [0, 1],
  ])],
  // It narrows to the end from which the loop slips.
  [/^hook$/, turnedForm([[0, 0], [1, 0], [0.94, 0.5], [0.7, 0.96], [0.5, 1], [0, 1]])],
];
