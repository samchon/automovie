import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** One cheek of a mortar's bed, sloped before and behind the trunnions that lie in it. */
const BED_CHEEK = plateForm(
  "x",
  [
    [-1, -1],
    [-0.2, -1],
    [1, -0.55],
    [1, 0.45],
    [-0.2, 0.92],
    [-1, 0.92],
  ],
  [],
  { inset: 0.03, run: 0.1 },
);

/** The round end of a bolt by which the crew shifts the bed. */
const BED_BOLT = turnedForm([
  [0, 0],
  [0.9, 0],
  [1, 0.04],
  [1, 0.96],
  [0.9, 1],
  [0, 1],
]);

/** The wooden and iron parts of a naval gun, a mortar and a swivel gun. */
export const CANNON_PIECES_DRESS: readonly IDetailForm.Row[] = [
  // A solid truck with a dished face round the hub on its axle.
  [/^truck-/, turnedForm([
    [0, 0], [0.95, 0], [1, 0.1], [1, 0.9], [0.95, 1], [0.86, 1], [0.84, 0.88], [0.34, 0.88], [0.32, 1], [0, 1],
  ])],
  // The bolts reach over the bed's sides to its stated width.
  [/^bed$/, piecedForm(
    { dress: easedForm(0.06), size: [0.88, 0.56, 1], at: [0, -0.22, 0] },
    { dress: BED_CHEEK, size: [0.2, 1, 0.8], at: [0.34, 0, 0] },
    { dress: BED_CHEEK, size: [0.2, 1, 0.8], at: [-0.34, 0, 0] },
    ...[-1, 1].flatMap((side) => [-1, 1].map((end) => ({
      dress: BED_BOLT,
      size: [0.08, [0, 0.08], [0, 0.08]],
      at: [scaled<never>(0.46, side), -0.2, scaled<never>(0.4, end)],
      turn: { z: 90 },
    } as const))),
  )],
  // A pin whose collar bears on the socket.
  [/^pin$/, turnedForm([
    [0, 0], [0.8, 0], [0.84, 0.04], [0.84, 0.3], [1, 0.34], [1, 0.46], [0.84, 0.5], [0.84, 0.86], [1, 0.92], [1, 1], [0, 1],
  ])],
  [/^yoke-/, turnedForm([[0, 0], [1, 0], [0.96, 0.2], [0.8, 0.5], [0.8, 0.78], [1, 0.88], [1, 1], [0, 1]])],
  // A bar from the breech to the knob in the gunner's hand.
  [/^tiller$/, turnedForm([
    [0, 0], [1, 0], [1, 0.05], [0.7, 0.09], [0.6, 0.2], [0.6, 0.55], [0.72, 0.68], [0.7, 0.84], [0.62, 0.88],
    [0.9, 0.91], [1, 0.945], [0.9, 0.98], [0.5, 1], [0, 1],
  ])],
];
