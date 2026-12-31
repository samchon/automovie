import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import { LIPSTICK_CUTS } from "./LIPSTICK_CUTS";

/**
 * The bullet of a lipstick along its own `+Y`, whose end is cut at the angle of a 3, 4, 5
 * triangle.
 *
 * @param exposure From its foot to its highest point, metres.
 */
export function bulletForm(
  exposure: IAutoMovieModelDeclaration.IBind<number, GroomingPropDrawDimension>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, GroomingPropDrawDimension> {
  const radius = { dimension: "waxRadius" } as const;
  const round = (along: IAutoMovieModelDeclaration.IQuantity<GroomingPropDrawDimension>) => ({
    type: "superellipse" as const,
    right: along,
    left: along,
    up: radius,
    down: radius,
    exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
  });
  return AutoMovieArchetypeSketch.sweep<GroomingPropDrawDimension>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: difference<GroomingPropDrawDimension>(exposure, { dimension: "endFall" }), z: 0 },
      ],
      normal: { x: 0, y: 0, z: 1 },
    },
    stations: LIPSTICK_CUTS.sections.map(({ at, slope, span }) => ({
      at,
      section: round({ dimension: span }),
      rotation: { axes: [{ x: 0, y: scaled<never>(-1, slope), z: 1 }, { x: 1, y: 0, z: 0 }] as const },
    })),
  });
}
