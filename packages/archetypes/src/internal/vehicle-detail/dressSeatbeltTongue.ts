import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { dressModel } from "../detail-forms/dressModel";
import { outlineForm } from "../detail-forms/outlineForm";
import { slab } from "../detail-forms/slab";
import { roundedRectangle } from "./roundedRectangle";

/** Dress a seat belt's tongue: the stamped plate, and the moulded grip with its finger ribs. */
export function dressSeatbeltTongue(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeSeatbeltTongue.Affordance, Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSeatbeltTongue.Affordance, Dimension> {
  return dressModel(model, detail, [[/^grip$/, GRIP]], () => [
    { part: "plate", form: plate() },
  ]);
}

type Dimension = AutoMovieArchetypeSeatbeltTongue.Dimension;
type Value = IDetailForm.Length<Dimension>;

/** The moulding, full where the fingers lie. A design choice. */
const GRIP: IDetailForm.Dress = bodies(
  slab("y", [[-0.5, 0.14, 0.2], [-0.3, 0.04, 0.2], [0.3, 0.04, 0.2], [0.5, 0.14, 0.2]]),
  ...[-0.24, -0.08, 0.08, 0.24].map((y) =>
    block([[[-0.5, 0.3], [0.5, -0.3]], [difference<never>(y, 0.04), sum<never>(y, 0.04)], [-0.5, 0.5]], "x")),
);

const least = (left: Value, right: Value): Value => ({
  operator: "min",
  left,
  right,
});
const back = (value: Value): Value => scaled(-1, value);

/** The declared outline and openings, with the corners that a hand and a buckle meet cut round. */
function plate(): IDetailForm.Form<Dimension> {
  const of = (dimension: Dimension): Value => quantity(dimension);
  const slotFoot = sum(of("gripHeight"), of("slotRib"));
  const slotHead = sum(slotFoot, of("slotHeight"));
  const foot = back(of("bladeLength"));
  const windowFoot = sum(foot, of("windowRib"));
  const head = scaled(0.5, of("width"));
  const blade = scaled(0.5, of("bladeWidth"));
  // Each cut stays in the steel round the openings.
  const lead = scaled(0.5, least(of("windowRib"), blade));
  const opening = (width: Value, from: Value, height: Value) => {
    const half = scaled(0.5, width);
    return roundedRectangle(
      [back(half), half],
      [from, sum(from, height)],
      scaled(0.3, least(width, height)),
    );
  };
  // The upper corners are those of a rectangle on the shoulders.
  const crown = roundedRectangle<Dimension>(
    [back(head), head], [0, sum(slotHead, of("slotRib"))], scaled(0.8, least(of("slotRib"), head))).slice(0, 2);
  return outlineForm(
    [
      ...crown,
      { x: back(head), y: 0 },
      { x: back(blade), y: 0 },
      { x: back(blade), y: sum(foot, lead) },
      { x: difference(lead, blade), y: foot },
      { x: difference(blade, lead), y: foot },
      { x: blade, y: sum(foot, lead) },
      { x: blade, y: 0 },
      { x: head, y: 0 },
    ],
    of("thickness"),
    [
      [0, 1],
      [1, 1],
    ],
    [
      opening(of("slotWidth"), slotFoot, of("slotHeight")),
      opening(of("windowWidth"), windowFoot, of("windowHeight")),
    ],
  );
}
