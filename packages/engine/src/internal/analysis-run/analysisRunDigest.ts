import { IAutoMovieAnalysisRun } from "@automovie/interface";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { runDigestText } from "./runDigestText";

export function analysisRunDigest(
  run: Omit<IAutoMovieAnalysisRun, "digest">,
): IAutoMovieAnalysisRun["digest"] {
  return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
    runDigestText(run),
  );
}
