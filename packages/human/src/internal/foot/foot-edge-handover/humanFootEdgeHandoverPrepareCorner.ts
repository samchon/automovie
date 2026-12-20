import { AutoMovieGeometryEnvelope } from "@automovie/geometry";
/**
 * Share of the derived tangent and curvature as a contact edge rises over
 * the floor.
 *
 * @param corner The heel's posterior corner's height, mm.
 * @returns The share at an edge height over the floor, in millimetres.
 */
export function humanFootEdgeHandoverPrepareCorner(
  corner: number,
): (
  height: number,
) => number {
  const smooth: (ratio: number) => number =
    AutoMovieGeometryEnvelope.prepareSmooth();
  return (height: number): number => smooth(height / corner);
}
