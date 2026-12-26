import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";

type Dimension = GroomingPropDrawDimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The bullet of a lipstick, whose end is cut at the angle of a 3, 4, 5 triangle. */
export function drawBullet(): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  const radius = scaled<Dimension>(0.5, quantity("tipDiameter"));
  const round = (along: Length) => ({
    type: "superellipse" as const,
    right: along, left: along, up: radius, down: radius,
    exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
  });
  return [{
    part: "bullet",
    form: Sketch.sweep<Dimension>({
      correspondence: "parameter",
      spine: {
        points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: difference(quantity("exposure"), scaled(0.75, radius)), z: 0 }],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [
        { at: 0, section: round(radius) },
        // The section's axes Z, X and Y, leaning about X.
        {
          at: 1, section: round(scaled(1 / 0.8, radius)),
          rotation: { x: -0.316227766, y: -0.316227766, z: -0.632455532, w: 0.632455532 },
        },
      ],
    }),
  }];
}
