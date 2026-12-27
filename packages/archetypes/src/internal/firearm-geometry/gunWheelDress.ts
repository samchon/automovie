import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A spoke from the nave, 0, to the rim, 1: square and stout at its foot, oval and slender above. */
const SPOKE: readonly (readonly [at: number, wide: number, deep: number, power: number])[] = [
  [0.05, 0.8, 1, 6],
  [0.2, 0.8, 1, 5],
  [0.26, 0.66, 0.84, 2],
  [0.6, 0.6, 0.78, 2],
  [0.82, 0.6, 0.78, 2],
  [0.9, 0.66, 0.84, 2],
];

/** Two opposite spokes in one bar through the nave. */
const PAIR: readonly IDetailForm.Station[] = [
  ...[...SPOKE].reverse().map(([at, wide, deep, power]): IDetailForm.Station => [0.5 - 0.5 * at, wide, deep, power]),
  ...SPOKE.map(([at, wide, deep, power]): IDetailForm.Station => [0.5 + 0.5 * at, wide, deep, power]),
];

/** A rim of felloes in its tire, open between the spokes, by shares from the axle to the tire. */
const RIM: IDetailForm.Row = [
  /^disc$/,
  ringForm([
    [0.86, 0.08],
    [0.87, 0],
    [0.965, 0],
    [0.97, 0.04],
    [0.985, 0],
    [1, 0],
    [1, 1],
    [0.985, 1],
    [0.97, 0.96],
    [0.965, 1],
    [0.87, 1],
    [0.86, 0.92],
  ]),
];

/** A turned nave under two iron bands, with the end of the axle in it. */
const NAVE: IDetailForm.Row = [
  /^nave-/,
  turnedForm([
    [0, 0],
    [1, 0],
    [1, 0.34],
    [0.94, 0.36],
    [0.94, 0.42],
    [0.99, 0.44],
    [0.97, 0.56],
    [0.86, 0.6],
    [0.76, 0.84],
    [0.82, 0.85],
    [0.82, 0.96],
    [0.76, 0.97],
    [0.72, 1],
    [0.34, 1],
    [0.32, 0.94],
    [0, 0.94],
  ]),
];

/** A spoked wheel whose outer face looks along `+X` or `-X` of its own frame. */
export const gunWheelDress = (
  side: 1 | -1,
  { carriage, spoke }: Readonly<AutoMovieArchetypeCannon.IFieldGunBuild>,
): readonly IDetailForm.Row[] => [
  RIM,
  NAVE,
  [/^spoke$/, piecedForm({
    dress: carvedForm("y", carriage.spokes % 2 === 0 ? PAIR : SPOKE),
    size: [1, 1, 1],
    // The bars lie on the plain disc's outer face, and the spokes stand in the rim's middle.
    at: [-side * (0.5 + 0.25 / spoke), 0, 0],
  })],
];
