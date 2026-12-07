import type { IAutoMoviePrimitiveShape } from "@automovie/interface";

import type { IPrimitiveMassArchetype } from "./IPrimitiveMassArchetype";
import { evaluatePrimitiveMassArchetype } from "./evaluatePrimitiveMassArchetype";

/**
 * A primitive's volume, centre and central moments per unit mass in its own
 * axes. Local volume must be finite and positive, and local principal moments
 * finite and positive; geometries outside that local representable domain are
 * refused.
 *
 * @param shape The primitive.
 * @returns Its volume, centroid and central inertia per unit mass, or null for
 *   a plane.
 * @throws {Error} For invalid dimensions or unrepresentable local properties.
 */
export function primitiveMassArchetype(
  shape: IAutoMoviePrimitiveShape,
): IPrimitiveMassArchetype | null {
  for (const [name, value] of Object.entries(shape))
    if (name !== "type" && value <= 0)
      throw new Error(`Mass primitive ${shape.type} needs positive ${name}`);
  const result: IPrimitiveMassArchetype | null =
    evaluatePrimitiveMassArchetype(shape);
  if (
    result !== null &&
    (result.volume <= 0 ||
      result.unit.x <= 0 ||
      result.unit.y <= 0 ||
      result.unit.z <= 0)
  )
    throw new Error(
      `Mass primitive ${shape.type} needs representable volume and principal moments`,
    );
  return result;
}
