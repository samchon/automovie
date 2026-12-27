import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

const { bar, knurled } = ROUND_DRESSES;

/** Two beads round a joint, with the tube's own wall between them. */
const BEADED_RING: IDetailForm.Dress = ringForm([
  [0.4, 0],
  [1, 0.05],
  [1, 0.16],
  [0.5, 0.2],
  [0.5, 0.8],
  [1, 0.84],
  [1, 0.95],
  [0.4, 1],
  [0, 1],
  [0, 0],
]);

const CROWN: IDetailForm.Dress = ringForm([
  [0.5, 0],
  [1, 0.08],
  [1, 0.6],
  [0.8, 0.85],
  [0.3, 1],
  [0, 1],
  [0, 0],
]);

/** The chimney that the player blows across, on a plate with a turned edge. */
const LIP_PLATE: IDetailForm.Dress = ringForm([
  [0.85, 0],
  [1, 0.1],
  [1, 0.35],
  [0.9, 0.5],
  [0.35, 0.8],
  [0.1, 1],
  [0, 0.95],
  [0, 0],
]);

/** A sleeve between the two collars that keep a key in its place on the rod. */
const SLEEVE: IDetailForm.Dress = ringForm([
  [0.9, 0],
  [1, 0.03],
  [1, 0.13],
  [0.7, 0.16],
  [0.7, 0.84],
  [1, 0.87],
  [1, 0.97],
  [0.9, 1],
  [0, 1],
  [0, 0],
]);

/** A drawn tone hole with a rolled edge. */
const CHIMNEY: IDetailForm.Dress = ringForm([
  [1, 0],
  [0.8, 0.08],
  [0.65, 0.72],
  [1, 0.8],
  [1, 0.94],
  [0.6, 1],
  [0, 1],
  [0, 0],
]);

/** A cup with its pad below and a shallow dish for the finger. */
const FLUTE_CUP: IDetailForm.Dress = turnedForm([
  [0.78, 0],
  [0.86, 0.05],
  [0.86, 0.3],
  [0.96, 0.32],
  [1, 0.4],
  [1, 0.72],
  [0.95, 0.86],
  [0.7, 1],
  [0.6, 1],
  [0, 0.9],
]);

/** The same with a round touch of pearl in a raised ring. */
const PEARLED_CUP: IDetailForm.Dress = turnedForm([
  [0.8, 0],
  [0.9, 0.04],
  [0.9, 0.26],
  [0.98, 0.28],
  [1, 0.34],
  [1, 0.52],
  [0.93, 0.64],
  [0.62, 0.72],
  [0.6, 0.97],
  [0.55, 1],
  [0.48, 1],
  [0.44, 0.93],
  [0.25, 0.95],
  [0, 0.96],
]);

/** A rod whose two ends turn on the heads of its pivots. */
const PIVOTED: IDetailForm.Dress = turnedForm([
  [0.7, 0],
  [1, 0, 0.3],
  [1, 0, 1.2],
  [0.86, 0, 1.4],
  [0.86, 1, -1.4],
  [1, 1, -1.2],
  [1, 1, -0.3],
  [0.7, 1],
]);

/** A post on a flange, with a ball that the rod goes through. */
const POST: IDetailForm.Dress = turnedForm([
  [0.8, 0],
  [1, 0, 0.2],
  [1, 0.3],
  [0.62, 0.4],
  [0.55, 1, -2],
  [0.87, 1, -1.5],
  [1, 1, -1],
  [0.87, 1, -0.5],
  [0.5, 1, -0.134],
  [0, 1],
]);

/** The collar that takes the neck, closed by a thumb screw. */
const NECK_COLLAR: IDetailForm.Dress = piecedForm(
  {
    dress: ringForm([
      [0.7, 0],
      [1, 0.05],
      [1, 0.3],
      [0.7, 0.36],
      [0.7, 0.64],
      [1, 0.7],
      [1, 0.95],
      [0.7, 1],
      [0, 1],
      [0, 0],
    ]),
    size: [1, 1, 1],
  },
  { dress: easedForm(0.14), size: [0.24, 0.6, 0.3], at: [0.56, 0, 0] },
  {
    dress: bar,
    size: [0.1, [0, 0.62], 0.1],
    at: [0.6, 0, 0.1],
    turn: { x: 90 },
  },
  {
    dress: knurled,
    size: [0.2, [0, 0.14], 0.2],
    at: [0.6, 0, 0.42],
    turn: { x: 90 },
  },
);

/** A neck with its foot ring and the cork that the mouthpiece is pushed on. */
const NECK: IDetailForm.Dress = ringForm([
  [1, 0],
  [2, 0, 0.3],
  [2, 0, 2.5],
  [1, 0, 3],
  [1, 1, -12],
  [1.8, 1, -11.5],
  [1.8, 1, -0.8],
  [1.2, 1],
  [0, 1],
  [0, 0],
]);

/** A beak cut down from above over a flat reed, which a band with two screws holds. */
const BEAK: IDetailForm.Dress = piecedForm(
  {
    dress: carvedForm("y", [
      [0, 0.9, 0.9],
      [0.03, 1, 1],
      [0.4, 0.96, 0.96],
      [0.55, 0.8, 0.95, 2.3, -0.13],
      [0.78, 0.5, 0.86, 2.6, -0.4],
      [0.97, 0.16, 0.72, 3, -0.68],
      [1, 0.08, 0.66, 3, -0.7],
    ]),
    size: [1, 1, 1],
  },
  {
    dress: ringForm(
      [
        [0.6, 0],
        [1, 0.08],
        [1, 0.3],
        [0.5, 0.4],
        [0.5, 0.6],
        [1, 0.7],
        [1, 0.92],
        [0.6, 1],
        [0, 1],
        [0, 0],
      ],
      0.86,
    ),
    size: [1.1, 0.24, 1.1],
    at: [0, -0.27, 0],
  },
  {
    dress: knurled,
    size: [0.18, [0, 0.24], 0.18],
    at: [0.4, -0.21, -0.56],
    turn: { z: 90 },
  },
  {
    dress: knurled,
    size: [0.18, [0, 0.24], 0.18],
    at: [0.4, -0.33, -0.56],
    turn: { z: 90 },
  },
);

/** A pipe with the wide receiver of the mouthpiece at its lower end. */
const RECEIVER: IDetailForm.Dress = ringForm([
  [1.4, 0],
  [2.4, 0, 0.5],
  [2.4, 0, 3],
  [1.9, 0, 3.4],
  [1.9, 0, 20],
  [1, 0, 24],
  [1, 1],
  [0, 1],
  [0, 0],
]);

/** A casing with a raised ring near either end. */
const CASING: IDetailForm.Dress = ringForm([
  [1, 0],
  [1, 0, 0.6],
  [1.35, 0, 0.8],
  [1.35, 0, 1.6],
  [1, 0, 1.8],
  [1, 1, -1.8],
  [1.35, 1, -1.6],
  [1.35, 1, -0.8],
  [1, 1, -0.6],
  [1, 1],
  [0, 1],
  [0, 0],
]);

/** A pearl laid in a metal cup. */
const VALVE_BUTTON: IDetailForm.Dress = turnedForm([
  [0.4, 0],
  [0.85, 0.2],
  [1, 0.45],
  [1, 0.85],
  [0.95, 1],
  [0.86, 1],
  [0.82, 0.9],
  [0.4, 0.8],
  [0, 0.78],
]);

/** What high detail shows of each wind instrument. */
export const WIND_DRESS = {
  flute: [
    [/^(head|foot)Ring$/, BEADED_RING],
    [/^crown$/, CROWN],
    [/^stopper$/, bar],
    [/^lipPlate$/, LIP_PLATE],
    [/RodPost\d$/, POST],
    [/Rod$/, PIVOTED],
    [/Sleeve$/, SLEEVE],
    [/Key\d?Hole$/, CHIMNEY],
    [/Key\d?$/, FLUTE_CUP],
  ],
  saxophone: [
    [/^neckCollar$/, NECK_COLLAR],
    [/^neck$/, NECK],
    [/^mouthpiece$/, BEAK],
    [/Sleeve$/, SLEEVE],
    [/Key\d?Hole$/, CHIMNEY],
    [/Key\d?$/, PEARLED_CUP],
  ],
  trumpet: [
    [/^leadPipe$/, RECEIVER],
    [/Casing$/, CASING],
    [/Cap$/, knurled],
    [/Button$/, VALVE_BUTTON],
  ],
} as const satisfies Readonly<Record<AutoMovieArchetypeWindInstrument.Kind, readonly IDetailForm.Row[]>>;
