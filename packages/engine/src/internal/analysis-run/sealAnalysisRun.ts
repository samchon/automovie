import { IAutoMovieAnalysisRun, IAutoMovieConstraintViolation, IAutoMovieValidation, type IAutoMovieSealAnalysisRun, type IAutoMovieViolationCollector } from "@automovie/interface";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { analysisRunDigest } from "./analysisRunDigest";
import { validateAnalysisRunContents } from "./validateAnalysisRunContents";

export function sealAnalysisRun(
  props: IAutoMovieSealAnalysisRun.IProps,
): IAutoMovieAnalysisRun {
  const draft: Omit<IAutoMovieAnalysisRun, "digest"> = {
    version: 1,
    protocol: "automovie.analysis-run.v1",
    id: props.id,
    domain: props.domain,
    subject: props.subject,
    inputRevision: props.inputRevision,
    solver: props.solver,
    settings: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
      props.settings,
    ),
    outcome: props.outcome,
  };
  const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
  validateAnalysisRunContents(draft, out);
  const validated: IAutoMovieValidation = out.toValidation();
  if (validated.success === false) {
    const first: IAutoMovieConstraintViolation = validated.violations[0]!;
    throw new Error(
      `analysis run "${props.id}" is invalid at ${first.path}: ${first.expected}`,
    );
  }
  return { ...draft, digest: analysisRunDigest(draft) };
}
