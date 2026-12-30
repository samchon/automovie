import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { GUN_WHEEL_NAVE } from "./GUN_WHEEL_NAVE";
import { GUN_WHEEL_RIM } from "./GUN_WHEEL_RIM";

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
const PAIR: IDetailForm.Dress = {
  type: "finish",
  bodies: [{
    form: {
      type: "drawn",
      axis: "y",
      stations: ([-1, 1] as const).flatMap((side) =>
        (side === -1 ? [...SPOKE].reverse() : SPOKE).map(([at, wide, deep, power]) => ({
          at: sum<never>(0.5, scaled<never>(side, scaled<never>(0.5, at))),
          section: { type: "ellipse" as const, half: [wide, deep] as const, power },
        })),
      ),
    },
  }],
};

/** The rim on the wheel's disc, open between the spokes. */
const RIM: IDetailForm.Row = [/^disc$/, ringForm(GUN_WHEEL_RIM)];

/** A spoked wheel whose outer face looks along `+X` or `-X` of its own frame. */
export const gunWheelDress = (
  side: 1 | -1,
  { spoke }: Readonly<AutoMovieArchetypeCannon.IFieldGunBuild>,
): { rows: readonly IDetailForm.Row[]; pair: IDetailForm.Dress; single: IDetailForm.Dress } => {
  const bar = (dress: IDetailForm.Dress) => piecedForm({
    dress,
    size: [1, 1, 1],
    // The bars lie on the plain disc's outer face, and the spokes stand in the rim's middle.
    at: [scaled<never>(-side, sum<never>(0.5, quotient<never>(0.25, spoke))), 0, 0],
  });
  return { rows: [RIM, GUN_WHEEL_NAVE], pair: bar(PAIR), single: bar(carvedForm("y", SPOKE)) };
};
