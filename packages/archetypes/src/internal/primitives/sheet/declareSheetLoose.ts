import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeSheet } from "../../../primitives/media/AutoMovieArchetypeSheet";
import { sheetLeaf } from "./sheetLeaf";

/** A limp sheet with no ports and no holds, left free to drape. */
export function declareSheetLoose(input: AutoMovieArchetypeSheet.ILooseInput): IAutoMoviePartLeaf {
  return sheetLeaf(input, {});
}
