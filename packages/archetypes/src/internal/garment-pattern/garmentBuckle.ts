import type { IAutoMovieGarmentSolid } from "@automovie/interface";

/** Estimated width of each metal bar, in metres. */
export const BUCKLE_BAR: number = 0.005;

/**
 * A rectangular buckle frame sized to a belt's width, lying on the outer face at its end.
 *
 * ESTIMATE: bar width (5 mm), opening length along the belt (24 mm), depth (4 mm) and
 * density, for which no source was found.
 *
 * @param bounds The named left and right extents of the frame in the belt chart.
 * @param density Kilograms per cubic metre of what it is made of.
 */
export function garmentBuckle(
  bounds: { readonly left: string; readonly right: string },
  density: number,
  material: IAutoMovieGarmentSolid.Material,
): IAutoMovieGarmentSolid.IBody {
  const depth: number = 0.004;
  const outerY: number = 0.017;
  return {
    shape: {
      type: "extrusion",
      outer: [
        { x: bounds.left, y: -outerY },
        { x: bounds.right, y: -outerY },
        { x: bounds.right, y: outerY },
        { x: bounds.left, y: outerY },
      ],
      wall: { thickness: BUCKLE_BAR },
      depth,
    },
    offset: { z: 0.002 },
    density,
    material,
  };
}
