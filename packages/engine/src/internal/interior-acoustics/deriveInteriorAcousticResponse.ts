import {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisRun,
  IAutoMovieProductionAcousticResponse,
  type IAutoMovieAcousticReceiver,
  type IAutoMovieAcousticSource,
  type IAutoMovieDeriveInteriorAcousticResponse,
} from "@automovie/interface";

import { SHA256_DIGEST_PATTERN } from "../model-validation/SHA256_DIGEST_PATTERN";
import { analyzeRoomAcoustics } from "../room-acoustics/analyzeRoomAcoustics";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import { metricGap } from "./metricGap";
import { metricValue } from "./metricValue";
import { refuseInteriorAcousticResponse } from "./refuseInteriorAcousticResponse";

export function deriveInteriorAcousticResponse(
  props: IAutoMovieDeriveInteriorAcousticResponse.IProps,
): IAutoMovieProductionAcousticResponse {
  if (SHA256_DIGEST_PATTERN.test(props.inputRevision) === false)
    throw new Error(
      "acoustic response input revision must be a SHA-256 digest",
    );
  if (props.sourceSpace === null && props.listenerSpace === null)
    return {
      success: true,
      value: {
        type: "available",
        path: "outdoor",
        profile: props.profile.id,
        inputRevision: props.inputRevision,
        reverberationTimeSeconds: null,
        directToDiffuseRatio: null,
        transmissionGain: null,
      },
    };
  if (props.sourceSpace === null || props.listenerSpace === null)
    return refuseInteriorAcousticResponse(
      "unsupported", null, props.sourceSpace === null ? "$input.sourceSpace" : "$input.listenerSpace", null,
      "source and listener room binding is incomplete; one endpoint is indoors and the other is unresolved",
      "Bind both endpoints to rooms or declare an outdoor path.",
    );
  const path: Exclude<
    IAutoMovieProductionAcousticResponse.Path,
    "outdoor"
  > =
    props.sourceSpace === props.listenerSpace ? "same-room" : "different-room";
  if (props.profile.kind === "adopted-response")
    return refuseInteriorAcousticResponse(
      "not-run", path, "$input.profile", props.profile.id,
      "the selected adopted response must be decoded and mapped before the engine can consume it",
      "Decode and bind the adopted response before asking the engine to use it.",
    );
  if (props.request === null)
    return refuseInteriorAcousticResponse(
      "not-run", path, "$input.request", null,
      `space "${props.sourceSpace}" has no adopted acoustic analysis input`,
      "Supply the acoustic analysis input for the source room.",
    );
  if (props.request.subject !== props.sourceSpace)
    throw new Error(
      `acoustic request subject "${props.request.subject}" does not match source space "${props.sourceSpace}"`,
    );
  if (props.request.inputRevision !== props.inputRevision)
    throw new Error(
      "acoustic request revision does not match the event input revision",
    );

  const analysis: IAutoMovieAnalysisRun = analyzeRoomAcoustics({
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
      // Both diffuse-field metrics depend on the same room constant.
      return refuseInteriorAcousticResponse(
        "unsupported", path, "$input.request", props.request.subject,
        metricGap(metrics, "room.reverberationTime"),
        "Provide admitted geometry and materials that determine the room constant.",
      );
    if (
      props.request.sources.length !== 1 ||
      props.request.receivers.length !== 1
    )
      return refuseInteriorAcousticResponse(
        "unsupported", path, "$input.request",
        { sources: props.request.sources.length, receivers: props.request.receivers.length },
        "an audible same-room response requires exactly one event source and one listener receiver",
        "Supply one event source and one listener receiver.",
      );
    const source: IAutoMovieAcousticSource = props.request.sources[0]!;
    const receiver: IAutoMovieAcousticReceiver = props.request.receivers[0]!;
    const distance: number = length(
      subtract(receiver.position, source.position),
    );
    const direct: number =
      source.directivity / (4 * Math.PI * distance * distance);
    const diffuse: number = 4 / roomConstant;
    return {
      success: true,
      value: {
        type: "available",
        path,
        profile: props.profile.id,
        inputRevision: props.inputRevision,
        reverberationTimeSeconds: reverberation,
        directToDiffuseRatio: direct / diffuse,
        transmissionGain: null,
      },
    };
  }

  const transmissionLoss: number | null = metricValue(
    metrics,
    "partition.compositeTransmissionLoss",
  );
  if (transmissionLoss === null)
    return refuseInteriorAcousticResponse(
      "unsupported", path, "$input.request", props.request.subject,
      metricGap(metrics, "partition.compositeTransmissionLoss"),
      "Supply the shared partition and its transmission properties.",
    );
  return {
    success: true,
    value: {
      type: "available",
      path,
      profile: props.profile.id,
      inputRevision: props.inputRevision,
      reverberationTimeSeconds: null,
      directToDiffuseRatio: null,
      transmissionGain: Math.pow(10, -transmissionLoss / 20),
    },
  };
}
