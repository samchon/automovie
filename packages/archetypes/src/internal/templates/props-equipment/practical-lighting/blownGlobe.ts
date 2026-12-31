import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** How a blown globe swells: shares of its height, and of the way from its foot's radius to its top's. */
const SWELL = [
  [0, 0, 1],
  [0.08, 0.06, 1],
  [0.22, 0.18, 1.07],
  [0.42, 0.36, 1.12],
  [0.62, 0.56, 1.1],
  [0.82, 0.8, 1.04],
  [1, 1, 1],
] as const;

/**
 * The blown glass globe of a lantern from its foot up `+Y`.
 *
 * @param globe The diameters of its foot and of its top, its height and the thickness of its
 *   glass, metres.
 */
export function blownGlobe<D extends string>(
  globe: Readonly<Record<"shade" | "crown" | "height" | "wall", Bind<D>>>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing["form"], D> {
  const { shade, crown, height, wall } = globe;
  const side = SWELL.map(([at, way, swell]) => ({
    x: scaled<D>(scaled<never>(0.5, swell), sum(scaled(difference<never>(1, way), shade), scaled(way, crown))),
    y: scaled<D>(at, height),
  }));
  const outline = [
    ...side,
    ...side.map(({ x, y }) => ({ x: difference<D>(x, wall), y })).reverse(),
  ];
  return AutoMovieArchetypeSketch.revolve<D>([...outline, outline[0]!]);
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
