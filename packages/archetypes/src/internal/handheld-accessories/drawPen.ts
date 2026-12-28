import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import { penNoseForm } from "./penNoseForm";

type Dimension = StationeryDrawDimension;

/** The point down to its writing ball and, on a click pen, the domed button. */
export function drawPen(
  clicks: boolean,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  return [
    {
      part: "point",
      form: penNoseForm<Dimension>(
        scaled(0.5, quantity("thickness")),
        scaled(0.5, quantity("tipDiameter")),
        quantity("pointLength"),
      ),
    },
    ...(clicks ? [{ part: "clickButton", form: PROP_DRESSES.button }] : []),
  ];
}
