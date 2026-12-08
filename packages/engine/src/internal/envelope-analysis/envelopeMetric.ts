import {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisWarning,
  type IAutoMovieEnvelopeRequest,
} from "@automovie/interface";

import { analysisMetric } from "../analysis-run/analysisMetric";
import type { IMetricProps } from "./IMetricProps";

/*
 * Forward one computed envelope metric to the shared target/gap builder with
 * this run's warning sink. Null values require a gap; same-unit target
 * matching remains with that owner rather than a second envelope policy.
 *
 * Target lookup costs O(T); the new metric and any warning belong to the run,
 * while this adapter retains no request or result between calls.
 */
export function envelopeMetric(
  request: IAutoMovieEnvelopeRequest,
  warnings: IAutoMovieAnalysisWarning[],
  props: IMetricProps,
): IAutoMovieAnalysisMetric {
  return analysisMetric({
    key: props.key,
    unit: props.unit,
    value: props.value,
    targets: request.targets,
    warnings,
    gap: props.gap,
    status: props.status,
  });
}
