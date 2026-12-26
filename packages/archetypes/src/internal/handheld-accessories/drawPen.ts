import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";

type Dimension = StationeryDrawDimension;

/**
 * A ballpoint's nose cone and the refill that stands out of it: shares of the length, and of
 * the way from the writing ball to the barrel.
 */
const NOSE = [
  [0, 1], [0.1, 0.96], [0.3, 0.84], [0.52, 0.66], [0.7, 0.46], [0.78, 0.34], [0.785, 0.2], [0.93, 0.12], [0.98, 0.05], [1, 0],
] as const;

/** The point down to its writing ball and, on a click pen, the domed button. */
export function drawPen(clicks: boolean): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const barrel = scaled<Dimension>(0.5, quantity("thickness"));
  const ball = scaled<Dimension>(0.5, quantity("tipDiameter"));
  const across = quantity<Dimension>("clickDiameter");
  return [
    {
      part: "point",
      form: Sketch.revolve<Dimension>(NOSE.map(([up, share]) => ({
        x: sum(scaled(1 - share, ball), scaled(share, barrel)),
        y: scaled(up, quantity("pointLength")),
      }))),
    },
    ...(clicks
      ? [{
          part: "clickButton",
          form: PROP_DRESSES.button<Dimension>({ size: { x: across, y: quantity("clickLength"), z: across } }),
        }]
      : []),
  ];
}
