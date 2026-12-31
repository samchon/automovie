import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";
import { edgedForm } from "./edgedForm";
import { piecedForm } from "./piecedForm";
import { ringForm } from "./ringForm";
import { turnedForm } from "./turnedForm";

/** Size the rolled corners and end plugs by the narrow side of a rectangular tube. */
const tubing = (axis: IDetailForm.Axis): IDetailForm.Dress =>
  edgedForm(axis, "shortest", 0.16, [
    [0, 0.12],
    [0, 0.05, 0.05],
    [0, 0.05, 0.07],
    [0, 0, 0.1],
    [1, 0, -0.1],
    [1, 0.05, -0.07],
    [1, 0.05, -0.05],
    [1, 0.12],
  ]);

/** A sheet or board whose corners are round and whose two faces have broken edges. */
const sheet = (
  axis: IDetailForm.Axis,
  unit: IDetailForm.Axis | "shortest" = axis,
): IDetailForm.Dress =>
  edgedForm(axis, unit, 1, [
    [0, 0.15],
    [0.15, 0],
    [0.85, 0],
    [1, 0.15],
  ]);

/** Foam in a cover on a board: the board stands in below, and a welt runs round the side. */
const cushion = (
  axis: IDetailForm.Axis,
  unit: IDetailForm.Axis | "shortest" = axis,
): IDetailForm.Dress =>
  edgedForm(axis, unit, 0.5, [
    [0, 0.3],
    [0.16, 0.3],
    [0.18, 0.12],
    [0.26, 0.03],
    [0.36, 0],
    [0.44, 0.02],
    [0.47, 0.05],
    [0.5, 0],
    [0.54, 0],
    [0.57, 0.05],
    [0.6, 0.02],
    [0.7, 0],
    [0.82, 0.05],
    [0.92, 0.15],
    [1, 0.36],
  ]);

/** A foam mat in a welded cover: soft edges and a weld round the middle of the side. */
const mat = (axis: IDetailForm.Axis): IDetailForm.Dress =>
  edgedForm(axis, axis, 0.4, [
    [0, 0.14],
    [0.05, 0.05],
    [0.14, 0],
    [0.46, 0],
    [0.48, 0.03],
    [0.52, 0.03],
    [0.54, 0],
    [0.86, 0],
    [0.95, 0.05],
    [1, 0.14],
  ]);

/** Bars across a sheet. The first axis faces out and the second runs along each bar. */
const treaded = (
  axis: IDetailForm.Axis,
  side: 1 | -1,
  across: IDetailForm.Axis = "x",
  unit: IDetailForm.Axis | "shortest" = axis,
): IDetailForm.Dress => {
  const count: number = 7;
  const flat = (
    along: IDetailForm.Length<never>,
    thick: IDetailForm.Length<never>,
    wide: number,
  ): IDetailForm.IPiece["size"] => {
    const size = (direction: IDetailForm.Axis) => direction === axis
      ? thick
      : direction === across
        ? wide
        : along;
    return [size("x"), size("y"), size("z")];
  };
  const face = sheet(axis, unit);
  return piecedForm(
    { dress: face, size: flat(1, 0.7, 1), at: flat(0, scaled<never>(-0.15, side), 0) },
    ...Array.from({ length: count }, (_, bar): IDetailForm.IPiece => ({
      dress: face,
      size: flat(0.05, 0.4, 0.86),
      at: flat(
        difference<never>(quotient<never>(sum<never>(bar, 1), sum<never>(count, 1)), 0.5),
        scaled<never>(0.3, side),
        0,
      ),
    })),
  );
};

/** Equal grooves round a sleeve between two shares of its length. */
const rings = (
  from: number,
  to: number,
  count: number,
  floor: number,
): IDetailForm.Meridian<IDetailForm.Length<never>> => {
  const pitch = quotient<never>(difference<never>(to, from), count);
  return Array.from({ length: count }, (_, ring) => {
    const at = (share: number) => sum<never>(from, scaled<never>(sum<never>(ring, share), pitch));
    return [[1, at(0.2)], [floor, at(0.35)], [floor, at(0.65)], [1, at(0.8)]] as const;
  }).flat();
};

/** Parts that gym and sports apparatus have in common. */
export const APPARATUS_DRESSES = {
  tubeX: tubing("x"),
  tubeY: tubing("y"),
  tubeZ: tubing("z"),

  sheetX: sheet("x"),
  sheetY: sheet("y"),
  sheetZ: sheet("z"),

  /** A foot plate held down by a bolt near each corner. */
  boltedY: piecedForm(
    { dress: sheet("y"), size: [1, 0.6, 1], at: [0, -0.2, 0] },
    ...([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map((
      [x, z],
    ): IDetailForm.IPiece => ({
      dress: turnedForm([[1, 0], [1, 0.7], [0.8, 1]]),
      size: [0.12, 0.5, [0, 0.12]],
      at: [scaled<never>(0.37, x), 0.25, scaled<never>(0.37, z)],
    })),
  ),

  /** The soft face looks up. */
  cushionY: cushion("y"),
  /** The soft face looks toward +Z. */
  cushionZ: cushion("z"),
  tongue: cushion("y", "shortest"),

  matX: mat("x"),
  matY: mat("y"),
  matZ: mat("z"),

  /** The bars look up. */
  treadY: treaded("y", 1),
  treadFront: treaded("z", 1),
  treadBack: treaded("z", -1),
  // Tall ribs take their bevel from their own shortest side.
  panelRibs: treaded("x", -1, "y", "shortest"),
  leftJaw: treaded("x", -1, "z", "shortest"),
  rightJaw: treaded("x", 1, "z", "shortest"),

  /** A rubber or foam sleeve that a hand closes round, with a plug in either end. */
  grip: turnedForm([
    [0.55, 0], [0.55, 0, 0.05], [0.85, 0, 0.05], [0.96, 0, 0.14], [1, 0, 0.3],
    ...rings(0.08, 0.92, 9, 0.94),
    [1, 1, -0.3], [0.96, 1, -0.14], [0.85, 1, -0.05], [0.55, 1, -0.05], [0.55, 1],
  ]),

  /** A long bar for two hands: bare steel between two rubber grips. */
  twoGrips: turnedForm([
    [0.7, 0], [0.94, 0, 0.08], [1, 0, 0.3], ...rings(0.02, 0.24, 5, 0.94),
    [1, 0.25], [0.8, 0.255], [0.8, 0.745], [1, 0.75], ...rings(0.76, 0.98, 5, 0.94),
    [1, 1, -0.3], [0.94, 1, -0.08], [0.7, 1],
  ]),

  /** A thick foam roller on a bar that stands out at both ends. */
  foam: turnedForm([
    [0.22, 0], [0.22, 0, 0.04], [0.8, 0, 0.04], [0.94, 0, 0.1], [1, 0, 0.24],
    [1, 1, -0.24], [0.94, 1, -0.1], [0.8, 1, -0.04], [0.22, 1, -0.04], [0.22, 1],
  ]),

  /** An upright under a pressed-on cap, told from its foot. */
  cappedPost: turnedForm([
    [0.92, 0], [1, 0, 0.08], [1, 1, -0.9], [0.94, 1, -0.86], [0.94, 1, -0.78], [1, 1, -0.74],
    [1, 1, -0.3], [0.94, 1, -0.12], [0.8, 1, -0.03], [0.5, 1],
  ]),

  /** A tube with a rolled bead and a sunk plug at either end. */
  beadedBar: turnedForm([
    [0.7, 0], [0.92, 0], [1, 0, 0.08], [1, 0, 0.2], [0.95, 0, 0.26], [0.95, 0, 0.34], [1, 0, 0.4],
    [1, 1, -0.4], [0.95, 1, -0.34], [0.95, 1, -0.26], [1, 1, -0.2], [1, 1, -0.08], [0.92, 1], [0.7, 1],
  ]),

  /** A wheel for a cable: a groove round its rim and a web sunk between rim and hub. */
  pulley: turnedForm([
    [0, 0], [0.26, 0], [0.3, 0.16], [0.7, 0.16], [0.75, 0.04], [0.94, 0.04], [1, 0.12], [1, 0.22],
    [0.84, 0.44], [0.84, 0.56], [1, 0.78], [1, 0.88], [0.94, 0.96], [0.75, 0.96], [0.7, 0.84],
    [0.3, 0.84], [0.26, 1], [0, 1],
  ]),

  /** A heavy wheel: a thick rim round a thin web and a hub that stands out. */
  flywheel: turnedForm([
    [0, 0], [0.16, 0], [0.18, 0.3], [0.78, 0.3], [0.81, 0.06], [0.97, 0.06], [1, 0.16],
    [1, 0.84], [0.97, 0.94], [0.81, 0.94], [0.78, 0.7], [0.18, 0.7], [0.16, 1], [0, 1],
  ]),

  /** A plate for a bar: a raised rim and hub round a sunk face, and an eased bore. */
  loadPlate: ringForm([
    [0.13, 0], [0.16, 0.1], [0.72, 0.1], [0.76, 0], [0.95, 0], [1, 0.08], [1, 0.92], [0.95, 1],
    [0.76, 1], [0.72, 0.9], [0.16, 0.9], [0.13, 1], [0.02, 1], [0, 0.94], [0, 0.06], [0.02, 0],
  ]),

  /** A bar's sleeve from its shoulder to its end cap. */
  barSleeve: turnedForm([
    [0.9, 0], [1, 0, 0.1], [1, 0, 0.5], [0.95, 0, 0.55], [0.95, 0, 0.7], [1, 0, 0.75],
    [1, 1, -0.5], [0.94, 1, -0.46], [0.94, 1, -0.36], [1, 1, -0.32], [1, 1, -0.16], [0.86, 1],
  ]),
} as const satisfies Readonly<Record<string, IDetailForm.Dress>>;
