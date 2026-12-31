import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { roundCounts } from "../primitive-meshing/roundCounts";

/**
 * A primitive drawing already has its final geometry. Check any circular
 * subdivision limit, but leave its hull and moments unbuilt. For dimensions
 * outside the range where even fifth powers are normal and finite, defer
 * to the general form so it can report the precise failing field.
 */
export function plainDrawing(shape: IAutoMoviePartLeaf.Shape): IModelForm["geometry"] | undefined {
  const limit = 0x10_0000_0000_0000_0000_0000_0000; // 2^100
  const safe = (x: number): boolean => x >= 1 / limit && x <= limit;
  if (shape.type === "box") {
    if (shape.edge || !safe(shape.width) || !safe(shape.height) || !safe(shape.depth))
      return undefined;
  } else if (shape.type === "sphere" || shape.type === "capsule" ||
    shape.type === "cone" || shape.type === "cylinder") {
    if (!safe(shape.radius) || (shape.type !== "sphere" && !safe(shape.height)))
      return undefined;
    if (shape.type === "cone" || shape.type === "cylinder") {
      try {
        roundCounts(shape);
      } catch (error) {
        if (error instanceof RangeError) return undefined;
        throw error;
      }
    }
  } else return undefined;
  return { type: "primitive", shape };
}
