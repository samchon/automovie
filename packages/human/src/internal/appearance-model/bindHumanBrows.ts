import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanBrowDraw } from "../brow-appearance/IHumanBrowDraw";
import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import type { IHumanAttachment } from "./IHumanAttachment";
import type { IHumanAttachmentPart } from "./IHumanAttachmentPart";
import { bindHumanAttachment } from "./bindHumanAttachment";

/**
 * Bind one side's brow to the body's own joints and shapes.
 *
 * Every vertex of a strip takes the binding of the skin point under it.
 *
 * @param body Prepared skinned body the set is bound to.
 * @param set Brow of one side.
 * @throws {Error} If the body has no skin.
 */
export function bindHumanBrows(
  body: IAutoMovieMesh,
  set: IHumanBrowSet,
): IHumanAttachmentPart {
  const draw: IHumanBrowDraw = {
    positions: new Float32Array(3 * set.count),
    normals: new Float32Array(3 * set.count),
  };
  return bindHumanAttachment(body, {
    vertices: set.vertices,
    roots: Array.from({ length: set.count }, (_: unknown, i: number): IHumanAttachment["roots"][number] => ({
      count: 1,
      shares: [3 * i, 3 * i + 1, 3 * i + 2].map((at: number): [number, number] =>
        [set.corners[at]!, set.weights[at]!]),
    })),
    uvs: set.uvs,
    indices: set.indices,
    draw,
    write(positions: ArrayLike<number>): void {
      set.sample(positions, draw);
    },
  });
}
