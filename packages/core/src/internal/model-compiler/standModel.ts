import type { IModelBounds } from "./IModelBounds";
import type { IModelContext } from "./IModelContext";
import { measureModelExtent } from "./measureModelExtent";

/**
 * Raise or lower every placed part by one height, so that the lowest point of
 * the model lies on the floor.
 *
 * The shift is that of `to_align_offset` of build123d `fce780c8c0`
 * (`src/build123d/geometry.py`) with `Align.MIN` along Y.
 *
 * @throws {Error} If the model draws a skin, which is bound to its bones where
 *   they were placed.
 */
export function standModel(context: IModelContext): void {
  for (const { id, element } of context.members.values())
    if (element?.shape.type === "skin")
      throw new Error(
        `its skin "${id}" is drawn where its bones were placed, so state stands on the anchor they hang from`,
      );
  const { min }: IModelBounds = measureModelExtent(context);
  for (const member of context.members.values()) {
    const { position, rotation } = member.frame!;
    member.frame = {
      position: { ...position, y: position.y - min.y },
      rotation,
    };
  }
}
