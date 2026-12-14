import {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisMetricGap,
  IAutoMovieAnalysisTarget,
  type IAutoMovieAnalysisMetricInput,
} from "@automovie/interface";

import { analysisTargetMet } from "./analysisTargetMet";

export function analysisMetric(
  props: IAutoMovieAnalysisMetricInput.IProps,
): IAutoMovieAnalysisMetric {
  const key: string = props.key;
  const unit: string = props.unit;
  const value: number | null = props.value;
  const gap: IAutoMovieAnalysisMetricGap | undefined = props.gap;
  if (value === null) {
    if (gap === undefined)
      throw new Error(
        `analysis metric "${key}" produced no value and must state why`,
      );
    return {
      key,
      unit,
      value: null,
      target: null,
      comparison: null,
      status: props.status ?? "not-run",
      gap,
    };
  }
  if (gap !== undefined)
    throw new Error(
      `analysis metric "${key}" carries both a value and a gap; a measured metric has no gap`,
    );
  const target: IAutoMovieAnalysisTarget | undefined = props.targets.find(
    (entry: IAutoMovieAnalysisTarget): boolean => entry.key === key,
  );
  if (target === undefined)
    return {
      key,
      unit,
      value,
      target: null,
      comparison: null,
      status: "untargeted",
      gap: null,
    };
  if (target.unit !== unit) {
    props.warnings.push({
      code: "target-unit-mismatch",
      detail: `target for "${key}" is declared in ${target.unit} while the metric is measured in ${unit}; the target was ignored`,
      subject: key,
    });
    return {
      key,
      unit,
      value,
      target: null,
      comparison: null,
      status: "untargeted",
      gap: null,
    };
  }
  return {
    key,
    unit,
    value,
    target: target.value,
    comparison: target.comparison,
    status: analysisTargetMet(value, target.value, target.comparison)
      ? "meets"
      : "misses",
    gap: null,
  };
}
