import type { IAutoMovieModelPart } from "@automovie/interface";

import { copyPlainContent } from "../plain-content/copyPlainContent";
import { freezeDrawings } from "./freezeDrawings";

/**
 * Hand out data with parts, so that its reader cannot change what the compiler keeps.
 *
 * Nobody has to write into a drawing, so every part and every reader hold the kept one, frozen, and so does
 * whatever else names its mesh. All the rest is copied.
 *
 * @param frozen The kept drawings that are frozen. Whoever hands out the same parts again
 *   passes it, so that no drawing is looked through anew.
 */
export function detachParts<
  Value extends { readonly parts: readonly IAutoMovieModelPart[] },
>(
  value: Value,
  frozen: ReturnType<typeof freezeDrawings> = freezeDrawings(value.parts),
): Value {
  return copyPlainContent(value, frozen);
}
