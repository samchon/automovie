import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MEASURE as M } from "../authored-measures/MEASURE";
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
  ): Sketch.ISection =>
    Sketch.section(station, [
      { point: [scaled(breadth, radius), 0] },
      { point: [0, scaled(depth, radius)] },
      { point: [scaled(M.times(-1, breadth), radius), 0] },
      { point: [0, scaled(M.times(-1, depth), radius)] },
    ]);
  // Place the rims at the poll and nose themselves. The jaw and lip run
  // along the full depth of the head between them. Roll the end profiles
  // over the nostrils beyond the nose, independently of the bar length.
  const rim = scaled(0.5, length);
  const cap = sum(rim, scaled(0.5, radius));
  const drawings: Drawing[] = [
    {
      part: "head",
      form: Sketch.loft([
        Sketch.section(scaled(-1, half), [{ point: [0, 0] }]),
        cheek(scaled(-1, cap), 0.9, 0.9),
        cheek(scaled(-1, rim), 1.06, 1.06),
        cheek(scaled(-0.5, rim), 1, 1.06),
        cheek(scaled(0.4, rim), 0.82, 1.04),
        cheek(rim, 1, 1.06),
        cheek(cap, 0.95, 0.95),
        Sketch.section(half, [{ point: [0, 0] }]),
      ]),
    },
  ];
  if (ears) {
    // A pinna widens above its hinge and narrows towards the tip.
    const pinna = (
      at: number,
      width: number,
      thickness: number,
    ): Sketch.ISection =>
      Sketch.section(M.times(at, M.times(ears.length, withers)), [
        { point: [M.times(width, M.times(ears.width, withers)), 0] },
        { point: [0, M.times(thickness, M.times(ears.plateThickness, withers))] },
        { point: [M.times(M.times(-1, width), M.times(ears.width, withers)), 0] },
        { point: [0, M.times(M.times(-1, thickness), M.times(ears.plateThickness, withers))] },
      ]);
    const form = Sketch.loft([
      pinna(-0.5, 0.32, 0.5),
      pinna(-0.22, 0.5, 0.48),
      pinna(0.15, 0.4, 0.38),
      pinna(0.45, 0.13, 0.18),
      Sketch.section(M.times(0.5, M.times(ears.length, withers)), [{ point: [0, 0] }]),
    ]);
    drawings.push({ part: "leftEar", form }, { part: "rightEar", form });
  }
  return drawings;
}
type Length = IAutoMovieModelDeclaration.IExpression<string>;

type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, string>;
