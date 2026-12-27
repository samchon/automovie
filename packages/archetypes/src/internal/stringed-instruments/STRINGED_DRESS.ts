import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";
import { windings } from "../detail-forms/windings";

/** An oval drawn in where the thumb and the finger lie. */
const EAR: IDetailForm.Outline = [
  [1, 0],
  [0.96, 0.45],
  [0.78, 0.8],
  [0.45, 1],
  [0.16, 0.92],
  [-0.16, 0.92],
  [-0.45, 1],
  [-0.78, 0.8],
  [-0.96, 0.45],
  [-1, 0],
  [-0.96, -0.45],
  [-0.78, -0.8],
  [-0.45, -1],
  [-0.16, -0.92],
  [0.16, -0.92],
  [0.45, -1],
  [0.78, -0.8],
  [0.96, -0.45],
];

const EYE: IDetailForm.Outline = [
  [1, 0],
  [0.87, 0.5],
  [0.5, 0.87],
  [0, 1],
  [-0.5, 0.87],
  [-0.87, 0.5],
  [-1, 0],
  [-0.87, -0.5],
  [-0.5, -0.87],
  [0, -1],
  [0.5, -0.87],
  [0.87, -0.5],
];

/** The frog of a bow: its throat in front, an eye on both sides and the band that spreads the hair. */
const frog = (throat: IDetailForm.Outline): IDetailForm.Dress => piecedForm(
  {
    dress: plateForm("z", [[-1, -1], [0.94, -1], [1, -0.94], ...throat], [], {
      inset: 0.05,
      run: 0.16,
    }),
    size: [1, 1, 1],
  },
  {
    dress: plateForm("z", EYE),
    size: [[0, 0.2], [0, 0.2], 1.04],
    at: [-0.1, -0.15, 0],
  },
  { dress: easedForm(0.1), size: [0.14, 0.28, 1.08], at: [0.41, -0.35, 0] },
);

/** Parts of bowed and plucked instruments and of their bows. */
export const STRINGED_DRESS = {
  /** A roll of the scroll seen from the side, with the flute along its back. */
  scroll: turnedForm([
    [0.78, 0], [0.9, 0.02], [1, 0.08], [1, 0.16], [0.9, 0.24], [0.86, 0.36], [0.93, 0.47], [0.93, 0.53], [0.86, 0.64],
    [0.9, 0.76], [1, 0.84], [1, 0.92], [0.9, 0.98], [0.78, 1],
  ]),

  /** The inner turn and the eye of the scroll at either side. */
  scrollEyes: turnedForm([
    [0, 0], [0.4, 0.01], [0.55, 0.05], [0.6, 0.09], [1, 0.1], [1, 0.9], [0.6, 0.91], [0.55, 0.95], [0.4, 0.99], [0, 1],
  ]),

  /** A tapered peg from its thin end to the collar under its head. */
  peg: turnedForm([
    [0.5, 0], [0.62, 0, 0.12], [0.86, 1, -4.4], [1, 1, -4.2], [1, 1, -3.6], [0.7, 1, -3.2], [0.62, 1],
  ]),

  /** The head that turns a wooden peg, with a pearl on both faces. */
  pegHead: piecedForm(
    { dress: plateForm("z", EAR, [], { inset: 0.1, run: 0.3 }), size: [1, 1, 1] },
    { dress: plateForm("z", EYE), size: [[0, 0.16], [0, 0.16], 1.1] },
  ),

  /** A cast button on a tuner's worm. */
  tunerButton: plateForm("y", EAR, [], { inset: 0.12, run: 0.3 }),

  /** The housing of a tuner's gears. */
  tunerCase: roundedBox(0.35),

  /** A post with the groove that takes the string's turns. */
  tunerPost: turnedForm([
    [0.9, 0], [1, 0, 0.1], [1, 1, -2.6], [0.72, 1, -2.2], [0.72, 1, -1], [1, 1, -0.6], [1, 1, -0.15], [0.85, 1],
  ]),

  /** A bone or ebony strip whose upper edges are worn round. */
  strip: roundedBox(0.3),

  /** The bow of a violin: its frog takes in the stick. */
  violinFrog: frog([[1, -0.4], [0.86, -0.18], [0.62, -0.06], [0.44, 0.12], [0.36, 0.45], [0.3, 1], [-0.86, 1], [-1, 0.86]]),

  /** The bow of a cello: its frog hangs under the stick. */
  celloFrog: frog([[1, -0.2], [0.9, 0.14], [0.68, 0.36], [0.6, 0.62], [0.58, 1], [-0.94, 1], [-1, 0.94]]),

  /** The head that rises from the stick to the hair, swept toward the tip. */
  bowHead: plateForm("z", [
    [-1, -1], [0.66, -1], [1, -0.94], [0.94, -0.84], [0.5, -0.5], [0.28, 0], [0.36, 0.5], [0.62, 0.82], [0.5, 1],
    [-1, 1], [-1, 0.3], [-0.62, 0.05], [-0.5, -0.35], [-0.62, -0.78], [-1, -0.86],
  ], [], { inset: 0.08, run: 0.2 }),

  /** A stick with its screw button, the wound grip before the frog and its taper to the head. */
  bowStick: turnedForm([
    [0.45, 0], [0.92, 0, 0.3], [0.92, 0, 1.6], [0.6, 0, 1.9], [0.6, 0, 2.1], [0.94, 0, 2.3], [0.92, 0.135], [1, 0.136],
    [1, 0.215], [0.9, 0.216], [0.62, 0.96], [0.72, 1],
  ]),

  /** The wire round the grip of a stick. */
  winding: windings(16, 0.86),

  /** The button that tightens a bow: a recessed grip between two full collars. */
  screw: turnedForm([[0.8, 0], [1, 0.1], [1, 0.2], [0.82, 0.3], [0.82, 0.75], [1, 0.85], [1, 1]]),

  /** A button that a strap hangs from by its waist. */
  strapButton: turnedForm([[0.85, 0], [0.55, 0.45], [1, 0.85], [0.9, 1]]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
