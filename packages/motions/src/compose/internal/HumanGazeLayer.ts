import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { HUMAN_GAZE_EYES } from "./HUMAN_GAZE_EYES";
import { HUMAN_GAZE_HEAD } from "./HUMAN_GAZE_HEAD";
import { HUMAN_GAZE_TRUNK } from "./HUMAN_GAZE_TRUNK";
import { humanGazeAim } from "./humanGazeAim";
import { humanGazeDirection } from "./humanGazeDirection";
import { humanGazeSaccade } from "./humanGazeSaccade";
import { humanGazeTurn } from "./humanGazeTurn";
import { splitHumanGaze } from "./splitHumanGaze";

/*
 * A gaze layer: from `from` the eyes, head and trunk turn
 * toward the target on their own timings and track it; from `to` they return. A
 * request that begins while an earlier one still holds the gaze turns the parts
 * on from where that one has them, so the gaze moves from target to target
 * without passing through rest.
 * Parameter requests: The gazes, in time order; each one's `from` after the
 * previous one's `from`.
 * Parameter name: The layer's name; `gaze` when absent.
 * Returns: The layer.
 */
export function humanGazeLayer(
  requests: readonly IAutoMovieMotionHumanGaze.ILayer[],
  name: string = "gaze",
): IAutoMovieMotionHumanLayer {
  // The largest eye movement a gaze shift times as a saccade, degrees: twice
  // the eyes' own share, `EYES`, since in large head-free gaze shifts the
  // eye's own saccade saturates near 30 degrees while the head carries the
  // rest (Freedman and Sparks 1997, J Neurophysiol 77:2328; Freedman 2008).
  const most: number = 2 * HUMAN_GAZE_EYES;

  // The longest any part takes to turn onto a target or back, seconds: the
  // saccade of `most`, the head's turn over its whole share `HEAD` and the
  // trunk's over `TRUNK`, so a request this long past its start or its return
  // has finished turning.
  const longest: number = Math.max(
    humanGazeSaccade(most),
    humanGazeTurn(
      Math.hypot(
        HUMAN_GAZE_HEAD.yaw,
        Math.max(HUMAN_GAZE_HEAD.down, HUMAN_GAZE_HEAD.up),
      ),
    ),
    humanGazeTurn(HUMAN_GAZE_TRUNK),
  );
  // The start of the request at an index.
  function fromAt(index: number): number {
    return requests[index]!.from;
  }
  return {
    name,

    // The eyes, the neck and the head, and the chest and lumbar spine
    // unless every gaze keeps the trunk out of the turn.
    channels: requests.every(
      (request: IAutoMovieMotionHumanGaze.ILayer): boolean =>
        request.with === "eyes" || request.with === "head",
    )
      ? ["head"]
      : ["head", "trunk"],
    apply: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      context: IAutoMovieMotionHumanLayer.IContext,
    ): IAutoMovieMotionHumanPosture => {
      const last: number =
        AutoMovieEngineKeyframeSearch.firstAfter(requests.length, fromAt, seconds) - 1;
      if (last < 0) return posture;

      // The requests still showing: the latest, and each earlier one while
      // the one after it may not yet have finished turning onto its own
      // target, so a new gaze starts from where the last one has the eyes,
      // head and trunk instead of from rest. A request whose return is
      // over shows nothing.
      const first: number =
        last > 0 && seconds - fromAt(last) < longest
          ? Math.max(
              0,
              AutoMovieEngineKeyframeSearch.firstAfter(
                last,
                (index: number): number => fromAt(index) - seconds,
                -longest,
              ) - 1,
            )
          : last;
      const resolution: IAutoMoviePoseResolution.Getter =
        prepareHumanPoseResolution(context.resolution);
      const stages: IStage[] = [];
      for (let k: number = first; k <= last; k++) {
        const request: IAutoMovieMotionHumanGaze.ILayer = requests[k]!;
        if (request.to !== undefined && seconds - request.to >= longest)
          continue;
        const point: IAutoMovieVector3 = context.aim(
          request.target,
          seconds,
        ).point;
        const towards: IStageTowards = humanGazeDirection(
          context.body,
          posture,
          point,
          resolution,
        );
        const amplitude: number = Math.hypot(towards.yaw, towards.pitch);
        const parts: IAutoMovieMotionHumanGaze.ISplit = splitHumanGaze(
          towards.yaw,
          towards.pitch,
          request.with ?? "auto",
        );
        const durations: Record<GazePart, number> = {
          eyes: humanGazeSaccade(Math.min(amplitude, most)),
          head: humanGazeTurn(Math.hypot(parts.head.yaw, parts.head.pitch)),
          trunk: humanGazeTurn(parts.trunk),
        };
        stages.push({ request, point, towards, durations });
      }
      if (stages.length === 0) return posture;

      // Each stage is faded by every later onset. Accumulate that product
      // once per part from the end, then apply the aims in authored order.
      const remaining: IAutoMovieMotionHumanGaze.IAimWeights = {
        eyes: 1,
        head: 1,
        trunk: 1,
      };
      const weights: IAutoMovieMotionHumanGaze.IAimWeights[] = [];
      for (let i: number = stages.length - 1; i >= 0; --i) {
        const stage: IStage = stages[i]!;
        const weight: IAutoMovieMotionHumanGaze.IAimWeights = {
          eyes: 0,
          head: 0,
          trunk: 0,
        };
        for (const part of PARTS) {
          const duration: number = stage.durations[part];
          const onset: number = transition(
            seconds,
            stage.request.from,
            duration,
          );
          const release: number =
            stage.request.to === undefined
              ? 0
              : transition(seconds, stage.request.to, duration);
          weight[part] = onset * (1 - release) * remaining[part];
          remaining[part] *= 1 - onset;
        }
        weights[i] = weight;
      }
      let out: IAutoMovieMotionHumanPosture = posture;
      stages.forEach((stage: IStage, index: number): void => {
        out = humanGazeAim(
          context.body,
          out,
          stage.point,
          stage.request.with ?? "auto",
          weights[index]!,
          resolution,
          index === 0 ? stage.towards : undefined,
        );
      });
      return out;
    },
  };
}

/*
 * A part of the body a gaze recruits on its own timing.
 */
type GazePart = "eyes" | "head" | "trunk";

const PARTS: readonly GazePart[] = ["eyes", "head", "trunk"];

/*
 * A target's direction from the eyes, degrees.
 */
type IStageTowards = { yaw: number; pitch: number };

/*
 * One request showing at an instant: the request, its target's point, its
 * direction from the posture under the layer and its parts' turn durations,
 * seconds.
 */
interface IStage {
  /*
   * The request.
   */
  request: IAutoMovieMotionHumanGaze.ILayer;

  /*
   * Where its target is at the instant, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * The target's direction from the eyes on the posture under the layer,
   * degrees.
   */
  towards: IStageTowards;

  /*
   * Each part's onset and return duration, seconds.
   */
  durations: Record<GazePart, number>;
}

/* A part's minimum-jerk onset or return progress. */
function transition(seconds: number, from: number, duration: number): number {
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    (seconds - from) / duration,
  );
}
