import { IAutoMovieAnalysisRun } from "@automovie/interface";
import { runDigestText } from "./runDigestText";
import { digestRenderText } from "../render-id-encoding/digestRenderText";

export function analysisRunDigest(
  run: Omit<IAutoMovieAnalysisRun, "digest">,
): IAutoMovieAnalysisRun["digest"] {
  return digestRenderText(
    runDigestText(run),
  );
}
