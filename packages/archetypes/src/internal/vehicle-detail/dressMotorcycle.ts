import { sum } from "../authored-measures/sum";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { dressModel } from "../detail-forms/dressModel";
import { outline } from "../detail-forms/outline";
import { slab } from "../detail-forms/slab";
import { softPad } from "../detail-forms/softPad";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";
import { lens } from "./lens";

/** Dress a motorcycle or a scooter, whose bodies differ by whether a board carries the feet. */
export function dressMotorcycle(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeMotorcycle.Affordance, AutoMovieArchetypeMotorcycle.Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMotorcycle.Affordance, AutoMovieArchetypeMotorcycle.Dimension> {
  if (detail !== "high") return model;
  const board: boolean = model.parts.some(({ id }) => id === "floorboard");
  return dressModel(model, detail, board ? SCOOTER : MOTORCYCLE, () => [
    { part: "handlebar", form: handlebar() },
  ]);
}

const across = (
  z: ICellDress.Place,
  wide: number,
  low: number,
  high: number,
): ICellDress.ISection =>
  ({ station: z, outline: outline([-wide, wide], [low, high], 0.12) });

/**
 * An engine under a tank: a crankcase with a cover on each side, a finned cylinder, a tank
 * that narrows to its rear, side panels, the plate of the swingarm and a silencer.
 */
const machine: IDetailForm.Dress = bodies(
  block([[-0.36, 0.36], [-0.5, -0.1], [-0.3, 0.32]], "x", 0.2),
  ...(["x", "-x"] as const).map((toward): ICellDress.IBody => ({
    stud: [[0.36, 0], [0.36, 0.12], [0.3, 0.17], [0.12, 0.17], [0.1, 0.2]],
    toward,
    at: [toward === "x" ? [0.5, -0.2] : [-0.5, 0.2], -0.3, 0.02],
  })),
  block([[-0.24, 0.24], [-0.14, 0.24], [-0.06, 0.28]], "y"),
  ...[-0.06, -0.01, 0.04, 0.09, 0.14].map((y) =>
    block([[-0.34, 0.34], [difference<never>(y, 0.012), sum<never>(y, 0.012)], [-0.12, 0.34]], "y", 0.05)),
  { axis: "z", sections: [across(-0.1, 0.24, 0.24, 0.5), across(0.2, 0.44, 0.16, 0.5), across(0.5, 0.3, 0.2, 0.5)] },
  block([[-0.34, 0.34], [0, 0.44], [-0.46, -0.06]], "x", 0.16),
  block([[-0.5, 0.5], [-0.1, 0.1], [-0.5, -0.24]], "y", 0.1),
  { stud: [[0.1, 0], [0.16, 0.08], [0.16, 1.05], [0.12, 1.12]], toward: "-z", at: [[-0.5, 0.17], -0.38, [-0.5, 1.12]] },
);

/** A shell that swells round the engine under the seat, with a louvred panel on each side. */
const shell: IDetailForm.Dress = bodies(
  slab("y", [
    [-0.5, 0.16, 0.2],
    [-0.1, 0, 0.3],
    [0.5, 0.1, 0.2],
  ]),
  ...[-0.24, -0.16, -0.08].map((y) => block([[-0.505, 0.505], [difference<never>(y, 0.02), sum<never>(y, 0.02)], [-0.24, 0.24]], "x")),
);

/** A bucket that narrows behind the glass in front of it. */
const bucket: IDetailForm.Dress = bodies(
  slab("z", [
    [-0.5, 0.24, 0.24],
    [-0.1, 0.08, 0.3],
    [0.5, 0, 0.3],
  ]),
);

const SHARED: readonly IDetailForm.Row[] = [
  [/^seat$/, softPad("y")],
  [/^headlamp-shell$/, bucket],
  [/^(headlamp|tail-lamp|indicator-.*)$/, lens("z")],
  [/^wheel-(front|rear)$/, WHEEL_DRESS.tyre],
  [/^wheel-(front|rear)-rim$/, WHEEL_DRESS.rim],
  [/^wheel-(front|rear)-hub$/, WHEEL_DRESS.flanged],
  [/^(front|rear)-axle$/, WHEEL_DRESS.bar],
];

const MOTORCYCLE: readonly IDetailForm.Row[] = [
  ...SHARED,
  [/^body$/, machine],
  [/^peg-/, WHEEL_DRESS.grip],
];

const SCOOTER: readonly IDetailForm.Row[] = [
  ...SHARED,
  [/^body$/, shell],
  [/^floorboard$/, BODY_DRESS.grooved],
];

/** A bar with a ribbed rubber grip behind its flange at each end. */
function handlebar(): IDetailForm.Form<AutoMovieArchetypeMotorcycle.Dimension> {
  const radius = scaled(0.5, quantity<AutoMovieArchetypeMotorcycle.Dimension>("gripDiameter"));
  const half = scaled(0.5, quantity<AutoMovieArchetypeMotorcycle.Dimension>("width"));
  const grip = quantity<AutoMovieArchetypeMotorcycle.Dimension>("gripLength");
  const rows = GRIP.map(([share, along]) =>
    ({ x: scaled(share, radius), y: difference(half, scaled(along, grip)) }));
  return AutoMovieArchetypeSketch.revolve<AutoMovieArchetypeMotorcycle.Dimension>([
    ...rows.map(({ x, y }) => ({ x, y: scaled(-1, y) })),
    ...[...rows].reverse(),
  ]);
}

/** Shares of the radius, and of the grip's length from the bar's end inward. */
const GRIP: readonly (readonly [radius: number, along: IDetailForm.Length<never>])[] = [
  [0.9, 0], [1.08, 0.03], [1.08, 0.08], [0.94, 0.1],
  ...[0.2, 0.36, 0.52, 0.68].flatMap((at) =>
    [[0.94, at], [1, sum<never>(at, 0.02)], [1, sum<never>(at, 0.08)], [0.94, sum<never>(at, 0.1)]] as const),
  [0.94, 0.9], [1.3, 0.92], [1.3, 1], [0.8, 1.02],
];
