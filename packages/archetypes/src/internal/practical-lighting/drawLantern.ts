import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { turnedForm } from "../detail-forms/turnedForm";

type Dimension = AutoMovieArchetypeLantern.Dimension;

/** The chimney: a skirt over the globe, a waist for the draught and a rolled hood. */
const CAP = turnedForm([
  [0.94, 0], [1, 0.02], [1, 0.12], [0.9, 0.17], [0.88, 0.34], [0.8, 0.38], [0.8, 0.52], [0.97, 0.56], [1, 0.6],
  [1, 0.66], [0.9, 0.8], [0.66, 0.92], [0.34, 1],
]);

/** How a blown globe swells: shares of its height, and of the way from its foot's radius to its top's. */
const SWELL = [[0, 0, 1], [0.08, 0.06, 1], [0.22, 0.18, 1.07], [0.42, 0.36, 1.12], [0.62, 0.56, 1.1], [0.82, 0.8, 1.04], [1, 1, 1]] as const;

/** The blown globe of a lantern and the cap that rises with it. */
export function drawLantern(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const across = quantity<Dimension>("crown");
  const shade = quantity<Dimension>("shade");
  const height = quantity<Dimension>("height");
  const wall = quantity<Dimension>("wall");
  const side = SWELL.map(([at, way, swell]) => ({
    x: scaled<Dimension>(0.5 * swell, sum(scaled(1 - way, shade), scaled(way, across))),
    y: scaled<Dimension>(at, height),
  }));
  const outline = [...side, ...side.map(({ x, y }) => ({ x: difference<Dimension>(x, wall), y })).reverse()];
  return [
    { part: "globe", form: Sketch.revolve<Dimension>([...outline, outline[0]!]) },
    {
      part: "cap",
      form: CAP<Dimension>({
        size: { x: across, y: difference(quantity("overall"), sum(quantity("fount"), height)), z: across },
      }),
    },
  ];
}
