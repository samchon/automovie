import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISkinSlopeLayout } from "../skinning/ISkinSlopeLayout";
import { prepareSkinSlopes } from "../skinning/prepareSkinSlopes";
import { measureTableBytes } from "./measureTableBytes";

/**
 * The GPU bytes of how a skin's weights change along it; zero where they do not.
 *
 * Each buffer vertex stores its first entry and their number, two floats, and one
 * texel holds each entry. The place at rest that they belong to is the position
 * buffer itself, except in the corners of a worn part.
 *
 * @param bufferVertices Vertices in the uploaded buffer.
 * @param worn Whether the buffer holds a vertex for each corner.
 */
export function measureSkinSlopeBytes(
  mesh: IAutoMovieMesh,
  bufferVertices: number,
  worn: boolean,
): number {
  const layout: ISkinSlopeLayout | undefined = prepareSkinSlopes(mesh);
  return layout === undefined
    ? 0
    : bufferVertices * (worn ? 5 : 2) * Float32Array.BYTES_PER_ELEMENT +
        measureTableBytes(layout.joints.length);
}
