import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";

/** One lobe of a scalloped tip, round to both of its ends. */
const LOBE: IDetailForm.Dress = carvedForm("z", [
  [0, 0.1, 0.1],
  [0.05, 0.44, 0.44],
  [0.17, 0.75, 0.75],
  [0.33, 0.94, 0.94],
  [0.5, 1, 1],
  [0.67, 0.94, 0.94],
  [0.83, 0.75, 0.75],
  [0.95, 0.44, 0.44],
  [1, 0.1, 0.1],
]);

/** A sheet whose lower and upper edges are folded over it, by the axis across the sheet. */
const hemmed = (across: "x" | "z"): IDetailForm.Dress => {
  const fold = (at: number): IDetailForm.IPiece => ({
    dress: roundedBox(0.3),
    size: across === "x" ? [2.6, 0.04, 1] : [1, 0.04, 2.6],
    at: [0, at, 0],
  });
  return piecedForm(
    { dress: roundedBox(0.1), size: [1, 1, 1] },
    fold(-0.48),
    fold(0.48),
  );
};

/** A roller that is nearly all wall, so that its rims are broken by a small share of it. */
const BARREL: IDetailForm.Row = [
  /^barrel$/,
  ringForm([
    [0.95, 0],
    [1, 0, 0.05],
    [1, 1, -0.05],
    [0.95, 1],
    [0.05, 1],
    [0, 1, -0.05],
    [0, 0, 0.05],
    [0.05, 0],
  ]),
];

/** The visible forms of each kitchen utensil's straight parts, and of a pin whose author turns its handles. */
export const KITCHEN_UTENSIL_DRESSES: Readonly<
  Record<AutoMovieArchetypeKitchenUtensil.Kind | "turnedPin", readonly IDetailForm.Row[]>
> = {
  turnedPin: [BARREL],
  peeler: [],
  grater: [[/^back$/, hemmed("z")], [/^side/, hemmed("x")]],
  rollingPin: [
    BARREL,
    // From the barrel: a bead, a neck for two fingers, the swell of the palm and a round end.
    [/Grip$/, turnedForm([
      [0.6, 0], [0.76, 0.02], [0.8, 0.05], [0.74, 0.08], [0.62, 0.1], [0.66, 0.16], [0.88, 0.3], [1, 0.5], [1, 0.72],
      [0.9, 0.87], [0.7, 0.95], [0.42, 0.99], [0, 1],
    ])],
  ],
  spatula: [],
  whisk: [],
  tongs: [[/^tip/, piecedForm(...[-0.29, 0, 0.29].map((y): IDetailForm.IPiece => (
    { dress: LOBE, size: [1, 0.42, 1], at: [0, y, 0] }
  )))]],
};
