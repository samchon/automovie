import type { IAutoMovieMesh } from "@automovie/interface";

import type { IShapeBuffers } from "./IShapeBuffers";

/**
 * Human, Core and Render share this well-known slot. A public getter would
 * box its payload and retire the slot on the original, shared template.
 */
export function readShapeBuffers(
  mesh: IAutoMovieMesh,
): IShapeBuffers | undefined {
  const key: unique symbol = Symbol.for("automovie.preparedMeshBuffers");
  return (mesh as IAutoMovieMesh & { [key]?: IShapeBuffers })[key];
}
