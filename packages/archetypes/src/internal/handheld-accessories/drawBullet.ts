import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";

type Dimension = GroomingPropDrawDimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * Oblique cuts of one round bar from the square one to that of a 3, 4, 5 triangle, each by the
 * tangent of half its lean. The turn between two of them is small enough to keep the bar round.
 */
const LEANS = [0, 1 / 9, 2 / 9, 1 / 3] as const;

/** The bullet of a lipstick, whose end is cut at the angle of a 3, 4, 5 triangle. */
export function drawBullet(): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  const radius = scaled<Dimension>(0.5, quantity("tipDiameter"));
  const round = (along: Length) => ({
    type: "superellipse" as const,
    right: along,
    left: along,
    up: radius,
    down: radius,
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
      stations: LEANS.map((tangent, index) => {
        const cosine = 0.5 / Math.sqrt(1 + tangent * tangent);
        const sine = tangent * cosine;
        return {
          at: index / (LEANS.length - 1),
          section: round(scaled((1 + tangent * tangent) / (1 - tangent * tangent), radius)),
          // The section's axes Z, X and Y, leaning about X.
          rotation: { x: sine - cosine, y: sine - cosine, z: -sine - cosine, w: cosine + sine },
        };
      }),
    }),
  }];
}
