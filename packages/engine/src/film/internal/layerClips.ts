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
import type { ILayerClipsEnvelope } from "./ILayerClipsEnvelope";
import type { ILayerClipsSample } from "./ILayerClipsSample";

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
  const envelopes: ILayerClipsEnvelope[] = clips.map(
    (
      clip: IAutoMovieMotion,
    ): { clip: IAutoMovieMotion; first: number; last: number } => ({
      clip,
      first: clip.keyframes[0]!.time,
      last: clip.keyframes[clip.keyframes.length - 1]!.time,
    }),
  );
  const timeSet: Set<number> = new Set(
    clips.flatMap((c: IAutoMovieMotion): number[] =>
      c.keyframes.map((k: IAutoMovieKeyframe): number => k.time),
    ),
  );
  const earliest: number = Math.min(
    ...envelopes.map(
      (e: { clip: IAutoMovieMotion; first: number; last: number }): number =>
        e.first,
    ),
  );
  const latest: number = Math.max(
    ...envelopes.map(
      (e: { clip: IAutoMovieMotion; first: number; last: number }): number =>
        e.last,
    ),
  );
  for (const { first, last } of envelopes) {
    if (first - earliest > BOUNDARY_EPSILON)
      timeSet.add(first - BOUNDARY_EPSILON);
    if (latest - last > BOUNDARY_EPSILON) timeSet.add(last + BOUNDARY_EPSILON);
  }
  const times: number[] = [...timeSet].sort(
    (a: number, b: number): number => a - b,
  );
  const keyframes: IAutoMovieKeyframe[] = times.map(
    (
      time: number,
    ): {
      time: number;
      pose: IAutoMoviePose;
      expression: IAutoMovieExpression | null;
      easing: "linear";
      bezier: null;
    } => {
      // An inserted boundary time may fall where NO envelope contributes (all
      // clips rootless and out of span). That instant is honestly rest.
      const samples: ILayerClipsSample[] = [];
      let expression: IAutoMovieExpression | null = null;
      for (const { clip, first, last } of envelopes) {
        if (time < first - 1e-9) continue; // not started: no claim yet
        const s: IAutoMovieMotionSample =
          AutoMovieEngineMotionSampling.sampleMotion(clip, time);
        if (time > last + 1e-9) {
          if (s.pose.root !== null)
            samples.push({
              pose: { skeleton: clip.skeleton, root: s.pose.root, joints: [] },
              weight: 1,
            });
          continue; // ended: the root persists, the joints release
        }
        samples.push({ pose: s.pose, weight: 1 });
        if (s.expression !== null) expression = s.expression;
      }
      return {
        time,
        pose:
          samples.length === 0
            ? { skeleton: clips[0]!.skeleton, root: null, joints: [] }
            : AutoMovieEngineMotionSampling.blendPoses(samples),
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
    loop: false,
    keyframes,
    gaitCycle: cycles.length === 1 ? cycles[0]! : null,
  };
}
