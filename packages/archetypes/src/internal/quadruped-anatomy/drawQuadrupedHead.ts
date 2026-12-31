import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IQuadrupedProportionsHead } from "./IQuadrupedProportionsHead";
import { measureQuadruped } from "./measureQuadruped";

// The coat ends at the poll. The head's local Y runs from poll to nose,
// with a cap of one radius at either end. Profile shares are artistic estimates.
export function drawQuadrupedHead(
  head: Readonly<IQuadrupedProportionsHead>,
  withers: number,
): Drawing[] {
  const { nose, ears } = head;
  const length: Length = "length" in nose
    ? measureQuadruped(nose.length, withers)
    : { dimension: "noseLength" };
  const radius: Length = measureQuadruped(head.radius, withers);
  const half: Length = sum(scaled(0.5, length), radius);
  const cheek = (
    station: Length,
    breadth: number,
    depth: number,
  ): AutoMovieArchetypeSketch.ISection =>
    AutoMovieArchetypeSketch.section(station, [
      { point: [scaled(breadth, radius), 0] },
      { point: [0, scaled(depth, radius)] },
      { point: [scaled(MEASURE.times(-1, breadth), radius), 0] },
      { point: [0, scaled(MEASURE.times(-1, depth), radius)] },
    ]);
  // Place the rims at the poll and nose themselves. The jaw and lip run
  // along the full depth of the head between them. Roll the end profiles
  // over the nostrils beyond the nose, independently of the bar length.
  const rim = scaled(0.5, length);
  const cap = sum(rim, scaled(0.5, radius));
  const drawings: Drawing[] = [
    {
      part: "head",
      form: AutoMovieArchetypeSketch.loft([
        AutoMovieArchetypeSketch.section(scaled(-1, half), [{ point: [0, 0] }]),
        cheek(scaled(-1, cap), 0.9, 0.9),
        cheek(scaled(-1, rim), 1.06, 1.06),
        cheek(scaled(-0.5, rim), 1, 1.06),
        cheek(scaled(0.4, rim), 0.82, 1.04),
        cheek(rim, 1, 1.06),
        cheek(cap, 0.95, 0.95),
        AutoMovieArchetypeSketch.section(half, [{ point: [0, 0] }]),
      ]),
    },
  ];
  if (ears) {
    // A pinna widens above its hinge and narrows towards the tip.
    const pinna = (
      at: number,
      width: number,
      thickness: number,
    ): AutoMovieArchetypeSketch.ISection =>
      AutoMovieArchetypeSketch.section(MEASURE.times(at, MEASURE.times(ears.length, withers)), [
        { point: [MEASURE.times(width, MEASURE.times(ears.width, withers)), 0] },
        { point: [0, MEASURE.times(thickness, MEASURE.times(ears.plateThickness, withers))] },
        { point: [MEASURE.times(MEASURE.times(-1, width), MEASURE.times(ears.width, withers)), 0] },
        { point: [0, MEASURE.times(MEASURE.times(-1, thickness), MEASURE.times(ears.plateThickness, withers))] },
      ]);
    const form = AutoMovieArchetypeSketch.loft([
      pinna(-0.5, 0.32, 0.5),
      pinna(-0.22, 0.5, 0.48),
      pinna(0.15, 0.4, 0.38),
      pinna(0.45, 0.13, 0.18),
      AutoMovieArchetypeSketch.section(MEASURE.times(0.5, MEASURE.times(ears.length, withers)), [{ point: [0, 0] }]),
    ]);
    drawings.push({ part: "leftEar", form }, { part: "rightEar", form });
  }
  return drawings;
}
type Length = IAutoMovieModelDeclaration.IExpression<string>;

type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, string>;
