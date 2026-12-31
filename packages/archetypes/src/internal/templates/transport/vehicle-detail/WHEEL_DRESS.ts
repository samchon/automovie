import { difference } from "../authored-measures/difference";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { bothEnds } from "./bothEnds";

/** Half of a tyre's tread from its shoulder to the middle, with two grooves. */
const TREAD: IDetailForm.Meridian = [
  [1, 0.18],
  [1, 0.33],
  [0.94, 0.35],
  [0.94, 0.41],
  [1, 0.43],
];

/** The same rows from the other end. */
const mirrored = (rows: IDetailForm.Meridian): IDetailForm.Meridian<IDetailForm.Length<never>> =>
  [...rows].reverse().map(([share, height]) => [share, difference<never>(1, height)]);

/** The wheel of a railway carriage: boss, web and rim, and its flange at the lower end. */
const RAIL: IDetailForm.Meridian = [
  [0, 0.05],
  [0.24, 0.05],
  [0.28, 0.2],
  [0.34, 0.38],
  [0.78, 0.48],
  [0.83, 0.2],
  [0.85, 0],
  [1.05, 0],
  [1.07, 0.06],
  [1.06, 0.18],
  [1, 0.28],
  [0.985, 0.92],
  [0.96, 1],
  [0.85, 1],
  [0.83, 0.75],
  [0.78, 0.6],
  [0.34, 0.5],
  [0.28, 0.8],
  [0.24, 0.95],
  [0, 0.95],
];

/** Turned forms of wheels, rims and round grips. Design choices. */
export const WHEEL_DRESS = {
  /** A tyre round an open bore: beads, bulged sidewalls, shoulders and two tread grooves. */
  tyre: ringForm([
    [0.1, 0.1], [0.4, 0.02], [0.7, 0], [0.92, 0.07], ...bothEnds(TREAD), [0.92, 0.93], [0.7, 1], [0.4, 0.98],
    [0.1, 0.9], [0, 0.8], [0, 0.2],
  ]),

  /** A smooth tyre of a small or a slow wheel. */
  slick: ringForm([
    [0.1, 0.08], [0.5, 0], [0.8, 0.1], [0.96, 0.3], [1, 0.5], [0.96, 0.7], [0.8, 0.9], [0.5, 1],
    [0.1, 0.92], [0, 0.8], [0, 0.2],
  ]),

  /** A tyre on its closed disc wheel, whose rim lies back behind the sidewall. */
  disc: turnedForm(bothEnds([
    [0, 0.06], [0.56, 0.06], [0.59, 0.02], [0.66, 0.02], [0.8, 0], [0.94, 0.05], ...TREAD,
  ])),

  /** A channel rim with its two flanges over the well that holds the tyre. */
  rim: ringForm([
    [0.4, 0], [1, 0], [1, 0.08], [0.55, 0.16], [0.55, 0.84], [1, 0.92], [1, 1], [0.4, 1], [0, 0.88], [0, 0.12],
  ]),

  /** A bored hub with a flange at each end for the spokes. */
  flanged: ringForm([
    [0.3, 0], [0.6, 0], [0.6, 0.08], [1, 0.1], [1, 0.18], [0.55, 0.22], [0.5, 0.5], [0.55, 0.78],
    [1, 0.82], [1, 0.9], [0.6, 0.92], [0.6, 1], [0.3, 1], [0, 0.98], [0, 0.02],
  ]),

  /** A bored collar whose edges are rolled. */
  collar: ringForm([
    [0.25, 0], [0.75, 0], [1, 0.08], [1, 0.92], [0.75, 1], [0.25, 1], [0, 0.92], [0, 0.08],
  ]),

  /** A solid hub: its flange with the ring of nuts, and a cap that ends the axle. */
  hub: piecedForm(
    {
      dress: turnedForm([
        [0.96, 0], [1, 0.05], [1, 0.62], [0.94, 0.68], [0.5, 0.72], [0.46, 0.92], [0.4, 0.98], [0.25, 1],
      ]),
      size: [1, 1, 1],
    },
    {
      dress: turnedForm([[1, 0], [1, 0.8], [0.7, 1]]),
      size: [0.1, 0.3, 0.1],
      at: [0.37, 0.27, 0],
      round: [8],
    },
  ),

  /** Railway wheels by the end at which their flange stands. */
  railLower: turnedForm(RAIL),
  railUpper: turnedForm(mirrored(RAIL)),

  /** A round grip with finger ribs and a swell at each end. */
  grip: turnedForm([
    [0.8, 0], [1, 0.04], [1, 0.09], [0.88, 0.12], [0.88, 0.2], [0.94, 0.22], [0.94, 0.29], [0.88, 0.31],
    [0.88, 0.39], [0.94, 0.41], [0.94, 0.48], [0.88, 0.5], [0.88, 0.58], [0.94, 0.6], [0.94, 0.67],
    [0.88, 0.69], [0.88, 0.77], [0.94, 0.79], [0.94, 0.86], [0.88, 0.88], [1, 0.91], [1, 0.96], [0.8, 1],
  ]),

  /** A sleeve of foam that swells in its middle between two hard ends. */
  foam: turnedForm(bothEnds([[0.8, 0], [0.86, 0.01], [0.86, 0.05], [0.96, 0.06], [0.98, 0.2], [1, 0.45]])),

  /** A bar between two collars. */
  bar: turnedForm(bothEnds([[0.94, 0], [1, 0.01], [1, 0.05], [0.94, 0.06], [0.82, 0.07]])),

  /** A round plate or pin whose edges are broken. */
  eased: turnedForm(bothEnds([[0.86, 0], [0.96, 0.03], [1, 0.1]])),

  /** A small wheel on its pin: a rounded tread, sunken cheeks and a boss round the bore. */
  roller: ringForm([
    [0.2, 0], [0.24, 0.16], [0.6, 0.16], [0.66, 0.04], [0.86, 0.04], [0.97, 0.2], [1, 0.5], [0.97, 0.8],
    [0.86, 0.96], [0.66, 0.96], [0.6, 0.84], [0.24, 0.84], [0.2, 1], [0, 1], [0, 0],
  ]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
