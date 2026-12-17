import type { IAutoMovieMaterial, IAutoMovieMesh } from "@automovie/interface";

import type { IHumanBrowPaint } from "../brow-appearance/IHumanBrowPaint";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { colorHumanMesh } from "./colorHumanMesh";
import { paintHumanBrowColors } from "./paintHumanBrowColors";

/**
 * Paint brows into a copy of a drawn body and its material.
 *
 * @param body Drawn body, with any skin tone already in its factors; only read.
 * @param material Material the body draws with; only read.
 * @param sources Prepared vertex behind each drawn vertex, or null when equal.
 * @param brows At most one paint per side.
 * @throws {RangeError} If the material has a black channel, or the map does
 *   not cover the body.
 */
export function paintHumanAppearanceBody(
  body: IAutoMovieMesh,
  material: IAutoMovieMaterial,
  sources: Int32Array | null,
  brows: readonly IHumanBrowPaint[],
): { readonly mesh: IAutoMovieMesh; readonly material: IAutoMovieMaterial } {
  const buffers: ReturnType<typeof readPreparedMeshBuffers> = readPreparedMeshBuffers(
    body,
  );
  const length: number = (buffers?.positions ?? body.positions).length;
  if (sources !== null && 3 * sources.length !== length)
    throw new RangeError("The drawn body does not match its vertex map.");
  const { r, g, b, a }: IAutoMovieMaterial["baseColor"] = material.baseColor;
  const painted: ReturnType<typeof paintHumanBrowColors> = paintHumanBrowColors(
    [r, g, b],
    buffers?.colors ?? body.colors ?? new Float32Array(length).fill(1),
    sources,
    brows,
  );
  return {
    mesh: colorHumanMesh(body, painted.factors),
    material: {
      ...material,
      baseColor: {
        r: painted.base[0],
        g: painted.base[1],
        b: painted.base[2],
        a,
        hex: null,
      },
    },
  };
}
