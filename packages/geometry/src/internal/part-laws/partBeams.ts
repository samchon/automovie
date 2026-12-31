import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { bindPartBeam } from "./bindPartBeam";
import { projectPartRows } from "./projectPartRows";

/** Only a valid measurement replaces the generated beam of a drawing. */
export function partBeams(
  compiled: IAutoMovieGeometryPartCompiled,
  issues: ModelIssues,
): IAutoMovieModelProducts["beams"] {
  if (!compiled.partLaws?.length) return compiled.model.stems;
  return projectPartRows(compiled, "stems", issues, (entries, name, scope, path) =>
    bindPartBeam(entries[name]!, scope, path, issues), compiled.model.stems);
}
