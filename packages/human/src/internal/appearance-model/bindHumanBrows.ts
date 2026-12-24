import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanBrowDraw } from "../brow-appearance/IHumanBrowDraw";
import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import { listHumanLidKeys } from "../eye-rig/listHumanLidKeys";
import type { IHumanAttachment } from "./IHumanAttachment";
import type { IHumanAttachmentPart } from "./IHumanAttachmentPart";
import { bindHumanAttachment } from "./bindHumanAttachment";

/**
 * Bind one side's brow to the body's own joints and shapes.
 *
 * Every vertex of a card takes the binding of the skin vertex under it. The
 * skin under the lower hairs turns a little with the lids, and the cards meet it
 * at the lids' key poses.
 *
 * @param body Prepared skinned body the set is bound to.
 * @param set Brow of one side, whose cards are bound.
 * @param skin Skin the body belongs to.
 * @throws {Error} If the body has no skin.
 */
export function bindHumanBrows(
  body: IAutoMovieMesh,
  { side, cards }: IHumanBrowSet,
  skin: IAutoMovieHumanPreparedSkin,
): IHumanAttachmentPart {
  const draw: IHumanBrowDraw = {
    positions: new Float32Array(3 * cards.count),
    normals: new Float32Array(3 * cards.count),
  };
  return bindHumanAttachment(body, {
    vertices: cards.vertices,
    roots: Array.from(cards.sources, (
      vertex: number,
    ): IHumanAttachment["roots"][number] =>
      ({ count: 1, shares: [[vertex, 1]] })),
    uvs: cards.uvs,
    indices: cards.indices,
    draw,
    write(positions: ArrayLike<number>): void {
      cards.sample(positions, draw);
    },
  }, { skin, poses: listHumanLidKeys(side, skin) });
}
