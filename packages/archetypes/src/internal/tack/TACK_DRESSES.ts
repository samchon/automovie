import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { easedForm } from "../detail-forms/easedForm";
import { edgedForm } from "../detail-forms/edgedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { strapForm } from "../detail-forms/strapForm";
import { turnedForm } from "../detail-forms/turnedForm";

const BAR: IDetailForm.Dress = easedForm(0.25);

/** A frame of four bars with its tongue across it. */
const BUCKLE = piecedForm(
  ...[-0.4, 0.4].map((up): IDetailForm.IPiece => ({ dress: BAR, size: [1, 0.2, 0.7], at: [0, up, 0] })),
  ...[-0.42, 0.42].map((out): IDetailForm.IPiece => ({ dress: BAR, size: [0.16, 1, 0.7], at: [out, 0, 0] })),
  { dress: BAR, size: [0.94, 0.14, 1] },
);

/** Roll the edges away from the neck and close the band on its front, clear of the lead on either side. */
const COLLAR: IDetailForm.Dress = {
  type: "finish",
  unit: "wall",
  bodies: [
    ...ringForm([
      [0.6, 0], [0.95, 0.04], [1, 0.1], [0.85, 0.16], [0.85, 0.84],
      [1, 0.9], [0.95, 0.96], [0.6, 1], [0, 1], [0, 0],
    ]).bodies,
    { form: BUCKLE, size: { x: 0.14, y: 0.9, z: [0, 1] }, at: { z: 1 } },
  ],
};

/** A row of tufts across a brush, spread at their tips. */
const TUFTS: IDetailForm.Dress = edgedForm("y", "z", 0.3, [
  [0, 0.05],
  [0.12, 0],
  [0.7, 0.1],
  [1, 0.12],
]);

/** Rigid fittings follow their parts. Straps, draped pads and cords keep their own curves. */
export const TACK_DRESSES = {
  worn: [
    [/^saddle$/, APPARATUS_DRESSES.cushionY],
    [/^stirrup-(left|right)$/, APPARATUS_DRESSES.treadY],
    [/^(pillionPad|pad|surcingle)$/, APPARATUS_DRESSES.matY],
    [/^handle-(left|right)$/, APPARATUS_DRESSES.grip],
    [/^blinker-(left|right)$/, APPARATUS_DRESSES.sheetX],
    [/^collar$/, COLLAR],
    [/^pack-(left|right)-pad$/, APPARATUS_DRESSES.matX],
    // Shoulders on the two ends of the neck beam, full stock under the hitch.
    [/^yoke-beam$/, turnedForm([
      [0.7, 0], [0.84, 0.02], [0.84, 0.08], [1, 0.09], [1, 0.12], [0.88, 0.13],
      [1, 0.36], [1, 0.64], [0.88, 0.87], [1, 0.88], [1, 0.91], [0.84, 0.92], [0.84, 0.98], [0.7, 1],
    ])],
    [/^(yoke-hitch|pack-(left|right)-hook)-(base|upright--?1)$/, ROUND_DRESSES.bar],
  ],
  // The lashings run round the short way, seated in the box at the face against the pad.
  load: [[/^load$/, piecedForm(
    { dress: easedForm(0.08), size: [1, 0.96, 0.96] },
    ...[-0.3, 0.3].map((along): IDetailForm.IPiece => ({
      dress: BAR, size: [0.035, 1, 1], at: [along, 0, 0],
    })),
  )]],
  halter: [
    [/^(crown|noseband)-(dorsal|ventral)$/, strapForm("z", "x")],
    [/^(crown|noseband)-(left|right)$/, strapForm("x", "z")],
    [/^cheek-/, strapForm("x", "y")],
    [/^buckle$/, BUCKLE],
  ],
  // A padded cuff under the strap that closes it.
  hobble: [[/Cuff$/, ringForm([
    [0.7, 0], [0.85, 0.05], [0.85, 0.3], [1, 0.34], [1, 0.66], [0.85, 0.7], [0.85, 0.95], [0.7, 1], [0, 1], [0, 0],
  ])]],
  lungeWhip: [
    // A bound grip between a butt cap and a collar.
    [/^handle$/, {
      type: "finish",
      unit: "x",
      bodies: [{
        form: {
          type: "turned",
          axis: "y",
          meridian: [
            [0.7, 0], [1, 0.02], [1, 0.06], [0.86, 0.08],
            ...Array.from({ length: 16 }, (_, ring) => {
              const offset = scaled<never>(0.049, ring);
              return [
                [1, sum<never>(0.1, offset)],
                [1, sum<never>(0.12, offset)],
                [0.86, sum<never>(0.135, offset)],
              ] as const;
            }).flat(),
            [1, 0.94], [1, 0.98], [0.7, 1],
          ],
        },
      }],
    }],
    // The stock tapers to the keeper that holds the lash.
    [/^stock$/, turnedForm([[1, 0], [0.55, 0.98], [0.8, 0.984], [0.8, 1]])],
    [/^lash$/, turnedForm([[1, 0], [0.86, 1]])],
    [/^lashEnd$/, turnedForm([[0.86, 0], [0.72, 1]])],
    // The popper is knotted to the lash and frays at its end.
    [/^popper$/, turnedForm([[0.7, 0], [1, 0.06], [1, 0.12], [0.6, 0.2], [0.7, 0.7], [1, 1]])],
  ],
  groomingBrush: [
    [/^back$/, edgedForm("y", "x", 0.25, [[0, 0.02], [0.15, 0], [0.55, 0], [0.85, 0.02], [1, 0.06]])],
    // The first and the last row follow the round ends of the back.
    [/^bristles$/, {
      type: "finish",
      unit: "x",
      bodies: [
        {
          form: TUFTS,
          size: { x: 0.8, z: quotient<never>(0.9, 12) },
          at: { z: quotient<never>(-11, 12) },
          repeat: { type: "row", count: 2, step: { z: quotient<never>(22, 12) } },
        },
        {
          form: TUFTS,
          size: { x: 0.96, z: quotient<never>(0.9, 12) },
          at: { z: -0.75 },
          repeat: { type: "row", count: 10, step: { z: quotient<never>(2, 12) } },
        },
      ],
    }],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
