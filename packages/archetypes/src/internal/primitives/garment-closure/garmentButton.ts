import type { IAutoMovieGarmentSolid } from "@automovie/interface";

/**
 * A button as a flat disc that lies on the side of the cloth out of which its site points.
 *
 * @param density Kilograms per cubic metre of what it is made of.
 */
export function garmentButton(
  {
    radius,
    thickness,
    offset,
    density,
  }: {
    readonly radius: number;
    readonly offset: number;
    readonly thickness: number;
    readonly density: number;
  },
  material: IAutoMovieGarmentSolid.Material,
): IAutoMovieGarmentSolid.IBody {
  return {
    shape: { type: "cylinder", radius, height: thickness },
    // The disc's axis turns from the site's `+Y` to its `+Z`, out of the cloth.
    turn: { x: 90 },
    offset: { z: offset },
    density,
    material,
  };
}
