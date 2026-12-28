import type { IAutoMovieModelDeclaration, IAutoMovieModelOutlinePoint } from "@automovie/interface";

import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;
type Outline = readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[];

/**
 * A plate cut from an outline in its own `X` and `Y`, centred on its own `Z`.
 *
 * @param outline Its corners and arcs, counterclockwise, metres.
 * @param depth Its thickness, metres.
 * @param area What the outline encloses without the holes, square metres, by which the plate
 *   takes its part of an object's mass.
 * @param more Its place, matter and mass, and the holes through it.
 */
export function cutPiece(
  outline: Outline,
  depth: Measure,
  area: Measure,
  more: Omit<IObjectPart.IPiece, "shape" | "volume"> & { readonly holes?: readonly Outline[] },
): IObjectPart.IPiece {
  const { holes, ...rest } = more;
  return {
    ...rest,
    shape: {
      type: "extrusion",
      outer: outline,
      depth,
      ...(holes !== undefined ? { holes } : {}),
    },
    volume: { operator: "*", left: area, right: depth },
  };
}
