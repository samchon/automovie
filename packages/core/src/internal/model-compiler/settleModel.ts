import type { IAutoMovieVector3 } from "@automovie/interface";

import { add } from "../vectors/vector3/add";
import type { IModelContext } from "./IModelContext";
import { measureModelExtent } from "./measureModelExtent";
import { placeModelAnchor } from "./placeModelAnchor";
import { readModelAnchor } from "./readModelAnchor";

/**
 * Move every placed part by one shift, so that the model's lowest point lies on
 * the floor, its stated origin lies over the model's, or both.
 *
 * The shift is that of `to_align_offset` of build123d `fce780c8c0`
 * (`src/build123d/geometry.py`): `Align.MIN` along Y for the floor, and
 * `Align.CENTER` about a given centre along X and Z for the origin.
 *
 * @throws {Error} If the origin names nothing, or the model draws a skin, which
 *   is bound to its bones where they were placed.
 */
export function settleModel(context: IModelContext): void {
  const { stands, origin } = context.declaration;
  if (stands !== true && origin === undefined) return;
  for (const { id, element } of context.members.values())
    if (element?.shape.type === "skin")
      throw new Error(
        `its skin "${id}" is drawn where its bones were placed, so place the anchor they hang from instead`,
      );
  let shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  if (origin !== undefined) {
    readModelAnchor(context, origin, new Set());
    const { x, z } = placeModelAnchor(context, origin).position;
    shift = { x: -x, y: 0, z: -z };
  }
  if (stands === true) shift.y = -measureModelExtent(context).min.y;
  for (const member of context.members.values()) {
    const { position, rotation } = member.frame!;
    member.frame = { position: add(position, shift), rotation };
  }
}
