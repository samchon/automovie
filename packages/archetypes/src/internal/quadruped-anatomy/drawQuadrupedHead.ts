import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IQuadrupedProportionsHead } from "./IQuadrupedProportionsHead";
import { measureQuadruped } from "./measureQuadruped";

type Length = IAutoMovieModelDeclaration.IExpression<string>;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, string>;

// The coat ends at the poll. The head's local Y runs from poll to nose,
// with a cap of one radius at either end. Profile shares are artistic estimates.
export function drawQuadrupedHead(
  head: Readonly<IQuadrupedProportionsHead>,
  withers: number,
): Drawing[] {
  const { nose, ears } = head;
  const length: Length = "length" in nose
    ? measureQuadruped(nose.length, withers)
    : withers * Math.sqrt(nose.drop * nose.drop + nose.ahead * nose.ahead);
  const radius: Length = measureQuadruped(head.radius, withers);
  const half: Length = sum(scaled(0.5, length), radius);
  const cheek = (at: number, breadth: number, depth: number): Sketch.ISection =>
    Sketch.section(scaled(at, half), [
      { point: [scaled(breadth, radius), 0] },
      { point: [0, scaled(depth, radius)] },
      { point: [scaled(-breadth, radius), 0] },
      { point: [0, scaled(-depth, radius)] },
    ]);
  const drawings: Drawing[] = [{
    part: "head",
    form: Sketch.loft([
      Sketch.section(scaled(-1, half), [{ point: [0, 0] }]),
      cheek(-0.86, 0.78, 0.76),
      cheek(-0.62, 1.06, 1.05),
      cheek(-0.25, 1, 1.04),
      cheek(0.38, 0.73, 0.96),
      cheek(0.7, 0.81, 1),
      cheek(0.92, 0.6, 0.62),
      Sketch.section(half, [{ point: [0, 0] }]),
    ]),
  }];
  if (ears) {
    // A pinna widens above its hinge and narrows towards the tip.
    const pinna = (at: number, width: number, thickness: number): Sketch.ISection =>
      Sketch.section(at * ears.length * withers, [
        { point: [width * ears.width * withers, 0] },
        { point: [0, thickness * ears.plateThickness * withers] },
        { point: [-width * ears.width * withers, 0] },
        { point: [0, -thickness * ears.plateThickness * withers] },
      ]);
    const form = Sketch.loft([
      pinna(-0.5, 0.32, 0.5), pinna(-0.22, 0.5, 0.48),
      pinna(0.15, 0.4, 0.38), pinna(0.45, 0.13, 0.18),
      Sketch.section(0.5 * ears.length * withers, [{ point: [0, 0] }]),
    ]);
    drawings.push({ part: "leftEar", form }, { part: "rightEar", form });
  }
  return drawings;
}
