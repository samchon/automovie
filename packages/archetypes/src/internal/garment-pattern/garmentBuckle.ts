import type { IAutoMovieGarmentSolid } from "@automovie/interface";

/**
 * A rectangular buckle frame sized to a belt's width, lying on the outer face at its end.
 *
 * ESTIMATE: bar width (5 mm), opening length along the belt (24 mm), depth (4 mm) and
 * density, for which no source was found.
 *
 * @param beltWidth Width of the belt in metres, spanned along the site's `+X`.
 * @param density Kilograms per cubic metre of what it is made of.
 */
export function garmentBuckle(
  beltWidth: number,
  density: number,
  material: IAutoMovieGarmentSolid.Material,
): IAutoMovieGarmentSolid.IBody {
  const bar: number = 0.005;
  const depth: number = 0.004;
  const innerX: number = beltWidth / 2;
  const innerY: number = 0.012;
  const outerX: number = innerX + bar;
  const outerY: number = innerY + bar;
  const area: number = 4 * (outerX * outerY - innerX * innerY);
  return {
    shape: {
      type: "extrusion",
      outer: [
        { x: -outerX, y: -outerY },
        { x: outerX, y: -outerY },
        { x: outerX, y: outerY },
        { x: -outerX, y: outerY },
      ],
      wall: { thickness: bar },
      depth,
    },
    offset: { z: depth / 2 },
    mass: area * depth * density,
    material,
  };
}
