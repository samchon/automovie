import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
} from "@automovie/interface";

import { listHumanLidKeys } from "../eye-rig/listHumanLidKeys";
import type { IHumanLashMesh } from "../eyelashes/IHumanLashMesh";
import type { IHumanLashRoot } from "../eyelashes/IHumanLashRoot";
import type { IHumanLashRow } from "../eyelashes/IHumanLashRow";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import { prepareHumanLashMesh } from "../eyelashes/prepareHumanLashMesh";
import type { IHumanAttachment } from "./IHumanAttachment";
import type { IHumanAttachmentPart } from "./IHumanAttachmentPart";
import { bindHumanAttachment } from "./bindHumanAttachment";

/**
 * Bind one side's lashes to the body's own joints and shapes.
 *
 * A whole shaft takes the binding of its root, which lies on a triangle of the
 * lid margin.
 *
 * @param body Prepared skinned body the set is bound to.
 * @param set Lashes of one side.
 * @param skin Skin the body belongs to. With it, the lashes also meet the lids
 *   at the key poses their shapes were sampled at.
 * @param draw Buffers that show the set. Tubes by default.
 * @throws {Error} If the body has no skin.
 */
export function bindHumanLashes(
  body: IAutoMovieMesh,
  set: IHumanLashSet,
  skin?: IAutoMovieHumanPreparedSkin,
  draw: IHumanLashMesh = prepareHumanLashMesh(set, "tube"),
): IHumanAttachmentPart {
  const count: number = draw.positions.length / 3 / set.count;
  return bindHumanAttachment(
    body,
    {
      vertices: set.vertices,
      roots: set.rows.flatMap((row: IHumanLashRow): IHumanAttachment["roots"] =>
        row.roots.map(
          (root: IHumanLashRoot): IHumanAttachment["roots"][number] => ({
            count,
            shares: root.corners.map(
              (corner: number, k: number): [number, number] => [
                corner,
                root.weights[k]!,
              ],
            ),
          }),
        ),
      ),
      uvs: draw.uvs,
      indices: draw.indices,
      draw,
      write(positions: ArrayLike<number>): void {
        draw.write(set.sample(positions));
      },
    },
    skin === undefined ? undefined : { skin, poses: listHumanLidKeys(set.side, skin) },
  );
}
