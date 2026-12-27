import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { copyPlainContent } from "../plain-content/copyPlainContent";
import { freezeDrawings } from "./freezeDrawings";

/**
 * Hand out data with parts, so that its reader cannot change what the compiler keeps.
 *
 * Nobody has to write into a drawing or a solid, so every part and every reader hold the kept one, frozen,
 * and so does whatever else names its mesh or its hull. All the rest is copied.
 *
 * @param frozen The kept drawings and solids that are frozen. Whoever hands out the same parts again
 *   passes it, so that no drawing is looked through anew.
 */
export function detachParts<
  Value extends {
    readonly parts: readonly IAutoMovieModelPart[];
    readonly cells?: IAutoMovieCompiledModel["cells"];
  },
>(
  value: Value,
  frozen: ReturnType<typeof freezeDrawings> = freezeDrawings({
    parts: value.parts,
    cells: value.cells,
  }),
): Value {
  return copyPlainContent(value, frozen);
}
