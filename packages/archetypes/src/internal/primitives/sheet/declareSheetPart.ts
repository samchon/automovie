import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeSheet } from "../../../primitives/media/AutoMovieArchetypeSheet";
import { sheetLeaf } from "./sheetLeaf";
import { sheetPinPorts } from "./sheetPinPorts";

/** A limp sheet with a yield law and a port on every pin. */
export function declareSheetPart(input: AutoMovieArchetypeSheet.IInput): IAutoMoviePartLeaf {
  return sheetLeaf(input, sheetPinPorts(input.pins));
}
