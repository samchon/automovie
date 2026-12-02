import {
  IAutoMovieGaitCycle,
  IAutoMovieMotion,
  IAutoMoviePose,
} from "@automovie/interface";
import type {
  IAutoMovieExpression,
  IAutoMovieKeyframe,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { BOUNDARY_EPSILON } from "./BOUNDARY_EPSILON";
import type { IClipEnvelope } from "./IClipEnvelope";
import type { IWeightedPose } from "./IWeightedPose";

/*
 * Sample each region clip at the union of its keyframe and boundary times, then
 * blend set axes with equal weights. Disjoint axes form a union; overlapping
 * axes take an arithmetic mean. A face clip supplies expression.
 *
 * Before its first frame a clip contributes nothing; after its last frame it
 * keeps only its root, preserving a walk destination while releasing joint and
 * expression claims.
 *
 * Boundary samples narrow preceding/following interpolation ramps to at most
 * BOUNDARY_EPSILON. Expressions interpolate against neutral when one endpoint
 * is absent, using segment easing like pose. These samples shorten transitions
 * rather than making discontinuous envelopes.
 */
export function layerClips(id: string, clips: IAutoMovieMotion[]): IAutoMovieMotion {
  const envelopes: IClipEnvelope[] = clips.map((clip): IClipEnvelope => ({
    skeleton: clip.skeleton,
    start: clip.keyframes[0]!.time,
    end: clip.keyframes[clip.keyframes.length - 1]!.time,
    sample: prepareSample(clip),
  }));
  const blend = AutoMovieEngineMotionSampling.prepareBlendPoses();
  const keyTimes: number[] = clips.flatMap((c: IAutoMovieMotion): number[] =>
    c.keyframes.map((k: IAutoMovieKeyframe): number => k.time),
  );
  const earliest: number = Math.min(
    ...envelopes.map((envelope): number => envelope.start),
  );
  const latest: number = Math.max(
    ...envelopes.map((envelope): number => envelope.end),
  );
  for (const { start, end } of envelopes) {
    if (start - earliest > BOUNDARY_EPSILON)
      keyTimes.push(start - BOUNDARY_EPSILON);
    if (latest - end > BOUNDARY_EPSILON) keyTimes.push(end + BOUNDARY_EPSILON);
  }
  // Filter malformed NaN-bearing input before sorting to retain first-occurrence
  // order when the original numeric comparator cannot order two entries.
  let times: number[];
  if (keyTimes.some(Number.isNaN)) {
    times = [];
    for (const time of keyTimes)
      if (!times.includes(time)) times.push(time === 0 ? 0 : time);
    times.sort((a, b) => a - b);
  } else {
    times = keyTimes
      .sort((a, b) => a - b)
      .filter((time, index, sorted) => index === 0 || time !== sorted[index - 1])
      .map((time) => time === 0 ? 0 : time);
  }
  const keyframes: IAutoMovieKeyframe[] = times.map(
    (
      t: number,
    ): {
      time: number;
      pose: IAutoMoviePose;
      expression: IAutoMovieExpression | null;
      easing: "linear";
      bezier: null;
    } => {
      // An inserted boundary time may fall where NO envelope contributes (all
      // clips rootless and out of span). That instant is honestly rest.
      const samples: IWeightedPose[] = [];
      let expression: IAutoMovieExpression | null = null;
      for (const { skeleton, start, end, sample } of envelopes) {
        if (t < start - 1e-9) continue; // not started: no claim yet
        const s: IAutoMovieMotionSample = sample(t);
        if (t > end + 1e-9) {
          if (s.pose.root !== null)
            samples.push({
              pose: { skeleton, root: s.pose.root, joints: [] },
              weight: 1,
            });
          continue; // ended: the root persists, the joints release
        }
        samples.push({ pose: s.pose, weight: 1 });
        if (s.expression !== null) expression = s.expression;
      }
      return {
        time: t,
        pose:
          samples.length === 0
            ? { skeleton: clips[0]!.skeleton, root: null, joints: [] }
            : blend(samples),
        expression,
        easing: "linear",
        bezier: null,
      };
    },
  );
  // A single stride clock survives layering; multiple clock-bearing clips
  // are ambiguous and clear the composite clock, even when clocks agree.
  const cycles: IAutoMovieGaitCycle[] = clips
    .map(
      (clip: IAutoMovieMotion): IAutoMovieGaitCycle | null =>
        clip.gaitCycle ?? null,
    )
    .flatMap((cycle: IAutoMovieGaitCycle | null): IAutoMovieGaitCycle[] =>
      cycle === null ? [] : [cycle],
    );

  return {
    id,
    skeleton: clips[0]!.skeleton,
    duration: times[times.length - 1]!,
    loop: "none",
    keyframes,
    gaitCycle: cycles.length === 1 ? cycles[0]! : null,
  };
}

/* Replay admission errors when the envelope first contributes to a key. */
function prepareSample(clip: IAutoMovieMotion): (t: number) => IAutoMovieMotionSample {
  try {
    return AutoMovieEngineMotionSampling.prepareSampleMotion(clip);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
