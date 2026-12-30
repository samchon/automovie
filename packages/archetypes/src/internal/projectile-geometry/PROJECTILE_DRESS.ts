import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { difference } from "../authored-measures/difference";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The lower half of a ball at every ten degrees, below the seam of its mould. */
const BOWL: IDetailForm.Meridian = [
  [0, 0],
  [0.174, 0.0075],
  [0.342, 0.03],
  [0.5, 0.067],
  [0.643, 0.117],
  [0.766, 0.1785],
  [0.866, 0.25],
  [0.94, 0.329],
  [0.985, 0.413],
  [0.9985, 0.483],
  [1.014, 0.49],
];

const LID: IDetailForm.Meridian<IDetailForm.Length<never>> = [...BOWL].reverse().map(
  ([radius, height]) => [radius, difference<never>(1, height)],
);

/** Two vanes and more are cut alike: high behind, low where they leave the shaft. */
export const FEATHER: IDetailForm.Row = [
  /^vane\d*$/,
  slabForm(
    "x",
    [
      [-1, -1],
      [1, -1],
      [0.92, -0.86],
      [0.7, -0.4],
      [0.35, 0.15],
      [-0.1, 0.62],
      [-0.5, 0.92],
      [-0.72, 1],
      [-0.88, 0.8],
      [-0.97, 0.35],
    ],
    [
      [0, 0.98],
      [0.3, 1],
      [0.7, 1],
      [1, 0.98],
    ],
  ),
];

const SHAFT_END: IDetailForm.Meridian = [
  [1, 1, -0.12],
  [0.9, 1],
  [0, 1],
];

const FUZE: IDetailForm.Row = [
  /^fuze$/,
  turnedForm([
    [0, 0],
    [0.72, 0],
    [0.86, 0.5],
    [1, 0.55],
    [1, 0.72],
    [0.82, 0.77],
    [0.34, 0.77],
    [0.3, 0.98],
    [0.2, 1],
    [0, 1],
  ]),
];

/** What each kind shows beside its plain body. */
export const PROJECTILE_DRESS: Readonly<Record<AutoMovieArchetypeProjectile.Kind, readonly IDetailForm.Row[]>> = {
  // The neck where it was cut from the mould is a small stub on its top.
  ball: [[/^ball$/, turnedForm([...BOWL, ...LID.slice(0, -1), [0.16, 1], [0, 1]])], FUZE],
  roundShot: [[/^roundShot$/, turnedForm([...BOWL, ...LID])], FUZE],
  grenade: [[/^grenade$/, turnedForm([...BOWL, ...LID])], FUZE],
  // Hewn faces all round, none like the next.
  stone: [[/^stone$/, carvedForm("y", [
    [0, 0.2, 0.26, 2.6], [0.03, 0.42, 0.36, 2.8, 0.02, 0.01], [0.13, 0.7, 0.68, 2.4, -0.02, 0.02],
    [0.3, 0.9, 0.94, 2.6, 0.02, -0.02], [0.47, 1, 0.97, 2.3, 0, 0.02], [0.62, 0.95, 0.98, 2.7, -0.02, 0],
    [0.8, 0.8, 0.76, 2.3, 0.02, 0.02], [0.93, 0.46, 0.52, 2.7, -0.02, 0.01], [1, 0.22, 0.2, 2.5],
  ])], FUZE],
  arrow: [
    [/^shaft$/, piecedForm(
      {
        dress: turnedForm([[0, 0], [1, 0], [1, 1, -0.12], ...SHAFT_END.slice(1)]),
        size: [1, [1, -2], 1],
        at: [0, [0, 1], 0],
      },
      // The nock is the slot between two horns.
      {
        dress: carvedForm("y", [
          [0, 0.5, 0.6], [0.05, 0.85, 0.9], [0.14, 1, 1], [1, 1, 1],
        ]),
        size: [0.34, [0, 2.2], 0.86],
        at: [0.31, [-0.5, 1.1], 0],
        round: [2],
      },
    )],
    FEATHER,
  ],
  bolt: [
    [/^shaft$/, turnedForm([[0, 0], [0.84, 0], [0.9, 0, 0.12], [1, 0.5], ...SHAFT_END])],
    FEATHER,
  ],
  // Tied off under the ball and over the powder, with the tail folded flat.
  cartridge: [[/^paper$/, carvedForm("y", [
    [0, 0.42, 0.42], [0.012, 0.5, 0.5], [0.03, 0.34, 0.34], [0.045, 0.34, 0.34], [0.07, 0.72, 0.72],
    [0.11, 0.94, 0.94], [0.15, 1, 1], [0.24, 1, 1], [0.27, 0.86, 0.86], [0.285, 0.86, 0.86], [0.31, 1, 1],
    [0.72, 1, 1], [0.78, 0.99, 0.9], [0.86, 0.98, 0.36], [0.9, 0.98, 0.2], [0.985, 0.98, 0.2], [1, 0.96, 0.14],
  ])]],
};
