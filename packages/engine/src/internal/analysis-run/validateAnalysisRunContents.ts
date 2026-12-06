import { IAutoMovieAnalysisMetric, IAutoMovieAnalysisOutcome, IAutoMovieAnalysisRun, IAutoMovieAnalysisSample, IAutoMovieAnalysisWarning, type IAutoMovieViolationAppendRangeTextSink } from "@automovie/interface";
import { AutoMovieEngineAnalysisMaxSamples } from "../../analysis/AutoMovieEngineAnalysisMaxSamples";
import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";
import { validateMetric } from "./validateMetric";

export function validateAnalysisRunContents(
  run: Omit<IAutoMovieAnalysisRun, "digest">,
  out: IAutoMovieViolationAppendRangeTextSink,
): void {
  const root: string = "$input";
  if (run.version !== 1)
    out.push(
      "type",
      `${root}.version`,
      `analysis run schema version must be 1, but was ${run.version}`,
      run.version,
    );
  if (run.protocol !== "automovie.analysis-run.v1")
    out.push(
      "type",
      `${root}.protocol`,
      `analysis run protocol must be "automovie.analysis-run.v1", but was ${String(run.protocol)}`,
      run.protocol,
    );
  out.nonEmpty(`${root}.subject`, run.subject, "analysis run subject");
  out.nonEmpty(
    `${root}.inputRevision`,
    run.inputRevision,
    "analysis run input revision",
  );

  out.nonEmpty(
    `${root}.solver.version`,
    run.solver.version,
    "solver version",
  );
  out.nonEmpty(
    `${root}.solver.model`,
    run.solver.model,
    "solver governing model",
  );
  if (!AutoMovieEngineSha256DigestPattern.test(run.settings))
    out.push(
      "type",
      `${root}.settings`,
      `analysis run settings must be a lowercase "sha256:" hex digest, but was ${String(run.settings)}`,
      run.settings,
    );

  const outcome: IAutoMovieAnalysisOutcome = run.outcome;
  if (outcome.success) {
    if (outcome.metrics.length === 0)
      out.push(
        "range",
        `${root}.outcome.metrics`,
        'a "solved" run must carry at least one metric; report an empty result as "not-run" or "unsupported"',
        outcome.metrics,
      );
    const measured: Set<string> = new Set<string>();
    const keys: Set<string> = new Set<string>();
    for (let index: number = 0; index < outcome.metrics.length; ++index) {
      const metric: IAutoMovieAnalysisMetric | undefined =
        outcome.metrics[index];
      const path: string = `${root}.outcome.metrics[${index}]`;
      if (metric === undefined) {
        out.push(
          "type",
          path,
          "a resident metric slot must contain its declared record",
          metric,
        );
        continue;
      }
      out.nonEmpty(`${path}.key`, metric.key, "metric key");
      out.nonEmpty(`${path}.unit`, metric.unit, "metric unit");
      if (keys.has(metric.key))
        out.push(
          "type",
          `${path}.key`,
          `metric key "${metric.key}" must be unique within a run`,
          metric.key,
        );
      keys.add(metric.key);
      validateMetric(metric, path, out);
      if (metric.value !== null) measured.add(metric.key);
    }

    if (outcome.samples.length > AutoMovieEngineAnalysisMaxSamples)
      out.push(
        "range",
        `${root}.outcome.samples`,
        `an analysis run carries at most ${AutoMovieEngineAnalysisMaxSamples} spatial samples, but had ${outcome.samples.length}`,
        outcome.samples.length,
      );
    const sampleIds: Set<string> = new Set<string>();
    for (let index: number = 0; index < outcome.samples.length; ++index) {
      const sample: IAutoMovieAnalysisSample | undefined =
        outcome.samples[index];
      const path: string = `${root}.outcome.samples[${index}]`;
      if (sample === undefined) {
        out.push(
          "type",
          path,
          "a resident sample slot must contain its declared record",
          sample,
        );
        continue;
      }
      if (sampleIds.has(sample.id))
        out.push(
          "type",
          `${path}.id`,
          `sample id "${sample.id}" must be unique within a run`,
          sample.id,
        );
      sampleIds.add(sample.id);
      if (!measured.has(sample.key))
        out.push(
          "type",
          `${path}.key`,
          `sample field "${sample.key}" names no metric of this run that produced a value; a field cannot be drawn for a measurement nobody made`,
          sample.key,
        );
      out.range(
        `${path}.value`,
        sample.value,
        -Number.MAX_VALUE,
        Number.MAX_VALUE,
        "sample value",
      );
      for (const axis of ["x", "y", "z"] as const)
        out.range(
          `${path}.position.${axis}`,
          sample.position[axis],
          -Number.MAX_VALUE,
          Number.MAX_VALUE,
          "sample position",
        );
    }

    for (let index: number = 0; index < outcome.warnings.length; ++index) {
      const warning: IAutoMovieAnalysisWarning | undefined =
        outcome.warnings[index];
      const path: string = `${root}.outcome.warnings[${index}]`;
      if (warning === undefined) {
        out.push(
          "type",
          path,
          "a resident warning slot must contain its declared record",
          warning,
        );
        continue;
      }
      out.nonEmpty(`${path}.code`, warning.code, "warning code");
      out.nonEmpty(`${path}.detail`, warning.detail, "warning detail");
      if (warning.subject !== null && warning.subject.trim() === "")
        out.push(
          "type",
          `${path}.subject`,
          "warning subject must be null or non-blank",
          warning.subject,
        );
    }
  } else if (outcome.type === "unsupported" || outcome.type === "not-run") {
    out.nonEmpty(
      `${root}.outcome.reason`,
      outcome.reason,
      `a "${outcome.type}" run reason`,
    );
    out.nonEmpty(
      `${root}.outcome.remedy`,
      outcome.remedy,
      `a "${outcome.type}" run remedy`,
    );
  } else {
    const status: unknown = (outcome as { status: unknown }).status;
    out.push(
      "type",
      `${root}.outcome.status`,
      `unknown analysis outcome status "${String(status)}"`,
      status,
    );
  }
}
