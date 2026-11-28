import {
  type IAutoMovieAcousticReceiver,
  type IAutoMovieAcousticSource,
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisRun,
  type IAutoMovieDeriveInteriorAcousticResponse,
  IAutoMovieProductionAcousticResponse,
} from "@automovie/interface";

import { AutoMovieEngineAnalysis } from "../../analysis/AutoMovieEngineAnalysis";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";

/*
 * Derive a closed room-path receipt from explicit space bindings and an
 * acoustic profile.
 */
export function deriveInteriorAcousticResponse(
  props: IAutoMovieDeriveInteriorAcousticResponse.IProps,
): IAutoMovieProductionAcousticResponse {
  if (AutoMovieEngineSha256DigestPattern.test(props.inputRevision) === false)
    throw new Error(
      "acoustic response input revision must be a SHA-256 digest",
    );
  if (props.sourceSpace === null && props.listenerSpace === null)
    return {
      success: true,
      path: "outdoor",
      profile: props.profile.id,
      inputRevision: props.inputRevision,
      reverberationTimeSeconds: null,
      directToDiffuseRatio: null,
      transmissionGain: null,
    };
  if (props.sourceSpace === null || props.listenerSpace === null)
    return {
      success: false,
      type: "unsupported",
      path: null,
      reason:
        "source and listener room binding is incomplete; one endpoint is indoors and the other is unresolved",
    };
  const path: Exclude<
    IAutoMovieProductionAcousticResponse["path"],
    "outdoor" | null
  > =
    props.sourceSpace === props.listenerSpace ? "same-room" : "different-room";
  if (props.profile.kind === "adopted-response")
    return {
      success: false,
      type: "not-run",
      path,
      reason:
        "the selected adopted response must be decoded and mapped before the engine can consume it",
    };
  if (props.profile.solver !== "sabine-broadband-v1")
    throw new Error("acoustic response solver is unsupported");
  if (props.request === null)
    return {
      success: false,
      type: "not-run",
      path,
      reason: `space "${props.sourceSpace}" has no adopted acoustic analysis input`,
    };
  if (props.request.subject !== props.sourceSpace)
    throw new Error(
      `acoustic request subject "${props.request.subject}" does not match source space "${props.sourceSpace}"`,
    );
  if (props.request.inputRevision !== props.inputRevision)
    throw new Error(
      "acoustic request revision does not match the event input revision",
    );

  const analysis: IAutoMovieAnalysisRun = AutoMovieEngineAnalysis.acoustics({
    request: props.request,
  });
  // The bounded acoustic analyzer always seals a solved run; unsupported
  // individual facts are metric gaps inside that solved outcome.
  const metrics: IAutoMovieAnalysisMetric[] = (
    analysis.outcome as Extract<
      IAutoMovieAnalysisRun["outcome"],
      { success: true }
    >
  ).metrics;
  if (path === "same-room") {
    const reverberation: number | null = metricValue(
      metrics,
      "room.reverberationTime",
    );
    const roomConstant: number | null = metricValue(metrics, "room.constant");
    if (reverberation === null || roomConstant === null)
      return {
        success: false,
        type: "unsupported",
        path,
        // The analyzer derives both diffuse-field metrics from one room
        // constant, so they gap together and share the reverberation reason.
        reason: metricGap(metrics, "room.reverberationTime"),
      };
    if (
      props.request.sources.length !== 1 ||
      props.request.receivers.length !== 1
    )
      return {
        success: false,
        type: "unsupported",
        path,
        reason:
          "an audible same-room response requires exactly one event source and one listener receiver",
      };
    const source: IAutoMovieAcousticSource = props.request.sources[0]!;
    const receiver: IAutoMovieAcousticReceiver = props.request.receivers[0]!;
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(receiver.position, source.position),
    );
    const direct: number =
      source.directivity / (4 * Math.PI * distance * distance);
    const diffuse: number = 4 / roomConstant;
    return {
      success: true,
      path,
      profile: props.profile.id,
      inputRevision: props.inputRevision,
      reverberationTimeSeconds: reverberation,
      directToDiffuseRatio: direct / diffuse,
      transmissionGain: null,
    };
  }

  const transmissionLoss: number | null = metricValue(
    metrics,
    "partition.compositeTransmissionLoss",
  );
  if (transmissionLoss === null)
    return {
      success: false,
      type: "unsupported",
      path,
      reason: metricGap(metrics, "partition.compositeTransmissionLoss"),
    };
  return {
    success: true,
    path,
    profile: props.profile.id,
    inputRevision: props.inputRevision,
    reverberationTimeSeconds: null,
    directToDiffuseRatio: null,
    transmissionGain: Math.pow(10, -transmissionLoss / 20),
  };
}

/*
 * Read one fixed analyzer metric key and return null for a sealed metric gap;
 * the analyzer's complete fixed-key population is required.
 */
function metricValue(
  metrics: IAutoMovieAnalysisMetric[],
  key: string,
): number | null {
  return (
    metrics.find(
      (metric: IAutoMovieAnalysisMetric): boolean => metric.key === key,
    )!.value ?? null
  );
}

/*
 * Read the corresponding fixed-key gap reason only after the response branch
 * established that metric is unavailable.
 */
function metricGap(metrics: IAutoMovieAnalysisMetric[], key: string): string {
  return metrics.find(
    (candidate: IAutoMovieAnalysisMetric): boolean => candidate.key === key,
  )!.gap!.reason;
}
