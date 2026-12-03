import {
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { normalizeClipTime } from "../../math/internal/normalizeClipTime";
import { AutoMovieEngineVelocityDt } from "../AutoMovieEngineVelocityDt";
import { velocityOver } from "./velocityOver";

/**
 * World root velocity of a node playing `clip` at clip-local `localTime`, in
 * metres per second, from a backward difference of the clip's root folded
 * through the node's staged placement.
 *
 * The window ends at `localTime` and spans {@link AutoMovieEngineVelocityDt}
 * where it can. A repeating clip's root can jump at the seam, so the window
 * never crosses it: within a cycle it is the trailing
 * `AutoMovieEngineVelocityDt`, in the cycle's first instants it shrinks to
 * `[0, phase]`, and exactly on the seam it measures the cycle's closing
 * stretch with the clip sampled unlooped, so reading `duration` does not wrap
 * to the cycle start. A mirror reads the incoming leg at each turn, with its
 * trailing window confined to that leg. A one-shot uses the trailing window
 * clamped at zero until its end. The held pose after its end has zero velocity. A window of zero length, such as a one-shot
 * at time zero, answers zero.
 *
 * `resolveBeatSnapshot` stores the result as an actor's `rootVelocity`, the
 * momentum the next beat continues.
 *
 * @param node Scene node whose staged transform the root is folded through.
 * @param clip Motion the node plays.
 * @param localTime Clip-local seconds the velocity is measured at.
 * @returns World velocity in metres per second.
 */
export function rootVelocityOf(
  node: IAutoMovieSceneNode,
  clip: IAutoMovieMotion,
  localTime: number,
): IAutoMovieVector3 {
  if (clip.loop === "repeat" && clip.duration > 0) {
    const phase: number = AutoMovieEngineMath.positiveModulo(
      localTime,
      clip.duration,
    );
    if (phase >= AutoMovieEngineVelocityDt)
      return velocityOver(node, clip, phase - AutoMovieEngineVelocityDt, phase);
    if (phase > 0) return velocityOver(node, clip, 0, phase);
    const unlooped: IAutoMovieMotion = { ...clip, loop: "none" };
    return velocityOver(
      node,
      unlooped,
      Math.max(0, clip.duration - AutoMovieEngineVelocityDt),
      clip.duration,
    );
  }
  if (clip.loop === "mirror" && clip.duration > 0 && localTime > 0) {
    const { time, reversedFromLeft } = normalizeClipTime.prepareMirrorClipTime(clip.duration)(
      localTime,
    );
    const unlooped: IAutoMovieMotion = { ...clip, loop: "none" };
    if (!reversedFromLeft)
      return velocityOver(
        node,
        unlooped,
        Math.max(0, time - AutoMovieEngineVelocityDt),
        time,
      );
    return AutoMovieEngineVector3.scale(
      velocityOver(
        node,
        unlooped,
        time,
        Math.min(clip.duration, time + AutoMovieEngineVelocityDt),
      ),
      -1,
    );
  }
  if (localTime > clip.duration) return { x: 0, y: 0, z: 0 };
  const t1: number = Math.min(Math.max(localTime, 0), clip.duration);
  return velocityOver(
    node,
    clip,
    Math.max(0, t1 - AutoMovieEngineVelocityDt),
    t1,
  );
}
