import assert from "node:assert/strict";
import type { IAutoMovieAnalysisMetric, IAutoMovieAnalysisRun, IAutoMovieAnalysisSample, IAutoMovieAnalysisWarning, IAutoMovieValidation } from "@automovie/interface";
import { AutoMovieEngineAnalysis } from "../../../analysis/AutoMovieEngineAnalysis";
import { AutoMovieEngineAnalysisMaxSamples } from "../../../analysis/AutoMovieEngineAnalysisMaxSamples";
import { hasViolation } from "../archetypes/hasViolation";
import { namedFacts } from "../archetypes/namedFacts";

/**
 * Execute the next ordered assertions of test_analysis_run_contract.
 *
 * Scenarios:
 *
 * 1. A field may only be drawn for a metric that produced a value.
 * 2. A warning must say something about something.
 * 3. A sealed archive keeps its digest.
 *
 * A sample must name a measured metric, have a distinct id; a warning requires
 * nonblank code/detail and a null or nonblank subject. These authored schema
 * requirements determine the exact type/range paths. The sample-limit case is
 * relative to the published bound and does not independently pin its numeric
 * value. Two valid samples contrast with gapped/unknown metric keys, duplicate
 * ids and one sample beyond the bound. Complete warnings with null/named
 * subjects contrast with each blank field. This part returns the warning sink
 * and metric-builder closure; later parts own builder target semantics and
 * summary results.
 */
export function assertAnalysisRunContractPart4(
  measured: (
    overrides?: Partial<IAutoMovieAnalysisMetric>,
  ) => IAutoMovieAnalysisMetric,
  solved: (
    metrics: IAutoMovieAnalysisMetric[],
    samples?: IAutoMovieAnalysisSample[],
    warnings?: IAutoMovieAnalysisWarning[],
  ) => IAutoMovieValidation,
  absent: (
    overrides?: Partial<IAutoMovieAnalysisMetric>,
  ) => IAutoMovieAnalysisMetric,
  at: (id: string, key: string, value?: number) => IAutoMovieAnalysisSample,
): {
  warnings: IAutoMovieAnalysisWarning[];
  build: (
    value: number | null,
    targets: Parameters<
      typeof AutoMovieEngineAnalysis.analysisMetric
    >[0]["targets"],
    extra?: Partial<
      Parameters<typeof AutoMovieEngineAnalysis.analysisMetric>[0]
    >,
  ) => IAutoMovieAnalysisMetric;
} {
  assert.deepEqual(namedFacts([
      [
        "a real field",
        (): boolean =>
          solved(
            [measured()],
            [
              at("a", "room.reverberationTime"),
              at("b", "room.reverberationTime"),
            ],
          ).success,
      ],
      [
        "a field of nothing",
        (): boolean =>
          hasViolation(
            solved([absent()], [at("a", "room.reverberationTime")]),
            "type",
            "$input.outcome.samples[0].key",
          ),
      ],
      [
        "a field of an unknown metric",
        (): boolean =>
          hasViolation(
            solved([measured()], [at("a", "room.clarity")]),
            "type",
            "$input.outcome.samples[0].key",
          ),
      ],
      [
        "a duplicated sample id",
        (): boolean =>
          hasViolation(
            solved(
              [measured()],
              [
                at("a", "room.reverberationTime"),
                at("a", "room.reverberationTime"),
              ],
            ),
            "type",
            "$input.outcome.samples[1].id",
          ),
      ],
      [
        "a grid past the bound",
        (): boolean =>
          hasViolation(
            solved(
              [measured()],
              Array.from(
                { length: AutoMovieEngineAnalysisMaxSamples + 1 },
                (_: unknown, index: number): IAutoMovieAnalysisSample =>
                  at(`s${index}`, "room.reverberationTime"),
              ),
            ),
            "range",
            "$input.outcome.samples",
          ),
      ],
    ]), {
      "a real field": true,
      "a field of nothing": true,
      "a field of an unknown metric": true,
      "a duplicated sample id": true,
      "a grid past the bound": true,
    }, "a field may only be drawn for a metric that produced a value");

  assert.deepEqual(namedFacts([
      [
        "stated in full",
        (): boolean =>
          solved(
            [measured()],
            [],
            [
              {
                code: "reverse-heat-flow",
                detail: "indoor is colder",
                subject: null,
              },
            ],
          ).success,
      ],
      [
        "about a named subject",
        (): boolean =>
          solved(
            [measured()],
            [],
            [{ code: "c", detail: "d", subject: "assembly:wall" }],
          ).success,
      ],
      [
        "blank code",
        (): boolean =>
          hasViolation(
            solved(
              [measured()],
              [],
              [{ code: " ", detail: "d", subject: null }],
            ),
            "type",
            "$input.outcome.warnings[0].code",
          ),
      ],
      [
        "blank detail",
        (): boolean =>
          hasViolation(
            solved(
              [measured()],
              [],
              [{ code: "c", detail: "", subject: null }],
            ),
            "type",
            "$input.outcome.warnings[0].detail",
          ),
      ],
      [
        "blank subject",
        (): boolean =>
          hasViolation(
            solved(
              [measured()],
              [],
              [{ code: "c", detail: "d", subject: " " }],
            ),
            "type",
            "$input.outcome.warnings[0].subject",
          ),
      ],
    ]), {
      "stated in full": true,
      "about a named subject": true,
      "blank code": true,
      "blank detail": true,
      "blank subject": true,
    }, "a warning must say something about something");

  const warnings: IAutoMovieAnalysisWarning[] = [];
  function build(
    value: number | null,
    targets: Parameters<
      typeof AutoMovieEngineAnalysis.analysisMetric
    >[0]["targets"],
    extra: Partial<
      Parameters<typeof AutoMovieEngineAnalysis.analysisMetric>[0]
    > = {},
  ): IAutoMovieAnalysisMetric {
    return AutoMovieEngineAnalysis.analysisMetric({
      key: "room.reverberationTime",
      unit: "s",
      value,
      targets,
      warnings,
      ...extra,
    });
  }

  const archiveMetric: IAutoMovieAnalysisMetric = {
    key: "room.workplane",
    unit: "lux",
    value: 250,
    target: null,
    comparison: null,
    status: "untargeted",
    gap: null,
  };
  const archiveOutcome: Extract<
    IAutoMovieAnalysisRun["outcome"],
    { success: true }
  > = {
    success: true,
    metrics: [archiveMetric],
    samples: [],
    warnings: [],
  };
  const sealInput: Parameters<
    typeof AutoMovieEngineAnalysis.sealAnalysisRun
  >[0] = {
    id: "run",
    domain: "daylight",
    subject: "room",
    inputRevision: "r1",
    solver: { id: "toy", version: "1", model: "fixed" },
    settings: "fixture",
    outcome: archiveOutcome,
  };
  const archive: IAutoMovieAnalysisRun =
    AutoMovieEngineAnalysis.sealAnalysisRun(sealInput);
  assert.deepEqual(archive.digest, "sha256:6d9d8af88e95e5027e8628aaf70f01b114fdc4019df8cf30bda3c53f00c686a1", "sealed archive digest");
  return { warnings, build };
}
