import { IAutoMovieAnalysisRun } from "@automovie/interface";

import { digestRenderText } from "../render-id-encoding/digestRenderText";
import { runDigestText } from "./runDigestText";

export function analysisRunDigest(
  run: Omit<IAutoMovieAnalysisRun, "digest">,
): IAutoMovieAnalysisRun["digest"] {
  return digestRenderText(runDigestText(run));
}
