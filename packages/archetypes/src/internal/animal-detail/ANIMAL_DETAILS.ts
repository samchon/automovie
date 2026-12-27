import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** Half a circle in steps of 15 degrees. */
const ROUND: IDetailForm.Meridian = [
  [0, 0],
  [0.259, 0.017],
  [0.5, 0.067],
  [0.707, 0.146],
  [0.866, 0.25],
  [0.966, 0.371],
  [1, 0.5],
  [0.966, 0.629],
  [0.866, 0.75],
  [0.707, 0.854],
  [0.5, 0.933],
  [0.259, 0.983],
  [0, 1],
];

const ball = turnedForm(ROUND);

/** From the neck to the snout: jaws broader than the neck, and a blunt muzzle. */
const muzzle = turnedForm(
  [
    [0, 0],
    [0.32, 0.03],
    [0.7, 0.12],
    [0.94, 0.3],
    [1, 0.42],
    [0.95, 0.56],
    [0.82, 0.76],
    [0.64, 0.9],
    [0.4, 0.98],
    [0, 1],
  ],
  "z",
);

/** An upper and a lower jaw, which part at the mouth. */
const JAWS: readonly IDetailForm.IPiece[] = [
  { dress: muzzle, size: [1, 0.66, 1], at: [0, 0.17, 0] },
  { dress: muzzle, size: [0.94, 0.5, 0.96], at: [0, -0.25, 0] },
];

const eyes = (
  size: IDetailForm.IPiece["size"],
  x: number,
  y: number,
  z: number,
): readonly IDetailForm.IPiece[] =>
  [x, -x].map((side) => ({ dress: ball, size, at: [side, y, z] }));

/**
 * What high detail shows of animals with rounded bodies. Local Z runs from the tail to the head.
 * Design choices after the common anatomy of each group.
 */
export const ANIMAL_DETAILS = {
  crab: [
    // The upper shell meets the lower one in a sharp margin.
    [/^shell$/, turnedForm([
      [0, 0], [0.5, 0.04], [0.8, 0.17], [0.94, 0.35], [1, 0.46], [1, 0.51], [0.95, 0.56], [0.86, 0.73],
      [0.68, 0.88], [0.4, 0.97], [0, 1],
    ])],
  ],
  frog: [[/^head$/, piecedForm(...JAWS)]],
  insect: [
    // The two compound eyes stand at the sides.
    [/^head$/, piecedForm({ dress: ball, size: [0.92, 1, 1] }, ...eyes([0.3, 0.62, 0.5], 0.35, 0.06, 0.06))],
    // The seams between the segments that carry the legs.
    [/^thorax$/, turnedForm([
      [0, 0], [0.44, 0.05], [0.71, 0.15], [0.87, 0.25], [0.84, 0.28], [0.92, 0.31], [1, 0.5], [0.9, 0.72],
      [0.85, 0.74], [0.85, 0.76], [0.71, 0.85], [0.44, 0.95], [0, 1],
    ], "z")],
    // Each plate lies over the front edge of the one behind it.
    [/^abdomen$/, turnedForm([
      [0, 0], [0.18, 0], [0.37, 0.15], [0.41, 0.152], [0.56, 0.3], [0.6, 0.302], [0.755, 0.45], [0.8, 0.452],
      [0.96, 0.6], [1, 0.602], [0.83, 0.8], [0.87, 0.802], [0.6875, 1], [0, 1],
    ]), "any"],
  ],
  snake: [[/^head$/, piecedForm(...JAWS, ...eyes([0.16, 0.16, 0.2], 0.4, 0.16, 0.2))]],
  spider: [
    // A groove parts the head from the thorax.
    [/^foreBody$/, turnedForm([
      [0, 0], [0.5, 0.03], [0.87, 0.16], [1, 0.36], [0.98, 0.52], [0.9, 0.64], [0.84, 0.67], [0.85, 0.71],
      [0.74, 0.86], [0.56, 0.96], [0.3, 1], [0, 1],
    ], "z")],
    // Broadest behind its middle, with the spinnerets at its end.
    [/^abdomen$/, turnedForm([
      [0, 0], [0.12, 0], [0.18, 0.045], [0.5, 0.08], [0.84, 0.2], [1, 0.42], [0.97, 0.6], [0.8, 0.8], [0.5, 0.94], [0, 1],
    ], "z")],
  ],
  squid: [
    // From the crown that carries the arms to the neck within the mantle.
    [/^head$/, turnedForm([
      [0, 0], [0.5, 0.03], [0.68, 0.1], [0.68, 0.16], [0.9, 0.24], [1, 0.42], [1, 0.58], [0.86, 0.8], [0.6, 0.94], [0, 1],
    ], "z")],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
