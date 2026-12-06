import { IAutoMovieAnalysisRun, IAutoMovieValidation, type IAutoMovieValidateAnalysisRun, type IAutoMovieViolationCollector } from "@automovie/interface";
import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { analysisRunDigest } from "./analysisRunDigest";
import { validateAnalysisRunContents } from "./validateAnalysisRunContents";

export function validateAnalysisRun(
  props: IAutoMovieValidateAnalysisRun.IProps,
): IAutoMovieValidation {
  const run: IAutoMovieAnalysisRun = props.run;
  const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
  validateAnalysisRunContents(run, out);
  if (!AutoMovieEngineSha256DigestPattern.test(run.digest))
    out.push(
      "type",
      "$input.digest",
      `analysis run digest must be a lowercase "sha256:" hex digest, but was ${String(run.digest)}`,
      run.digest,
    );
  const expected: string = analysisRunDigest(run);
  if (run.digest !== expected)
    out.push(
      "type",
      "$input.digest",
      `analysis run digest ${run.digest} does not seal its own contents ${expected}`,
      run.digest,
    );
  if (props.revision !== undefined && run.inputRevision !== props.revision)
    out.push(
      "type",
      "$input.inputRevision",
      `analysis run read design revision "${run.inputRevision}" while the design is at "${props.revision}"; the result is stale`,
      run.inputRevision,
    );
  return out.toValidation();
}
