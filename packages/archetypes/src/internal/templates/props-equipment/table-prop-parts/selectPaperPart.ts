import type { AutoMovieArchetypePaper } from "../../../../templates/props/AutoMovieArchetypePaper";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareFoldedMapPart } from "./declareFoldedMapPart";
import { PAPER_REFERENCE } from "./PAPER_REFERENCE";
import { declarePaperSheetPart } from "./declarePaperSheetPart";

export function selectPaperPart(params: AutoMovieArchetypePaper.IPartParams = {}): IAutoMoviePartAssembly {
  return params.format === "foldedMap"
    ? declareFoldedMapPart(params, PAPER_REFERENCE.foldedMap)
    : declarePaperSheetPart(params, PAPER_REFERENCE.sheet);
}
