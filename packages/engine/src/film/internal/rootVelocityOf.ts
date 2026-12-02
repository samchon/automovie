import {
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVelocityDt } from "../AutoMovieEngineVelocityDt";
import { velocityOver } from "./velocityOver";

/**
 * World root velocity of a node playing `clip` at clip-local `localTime`, in
 * metres per second, from a backward difference of the clip's root folded
 * through the node's staged placement.
 *
 * The window ends at `localTime` and spans {@link AutoMovieEngineVelocityDt}
 * where it can. A looping clip's root jumps back at the seam, so the window
 * never crosses it: within a cycle it is the trailing
 * `AutoMovieEngineVelocityDt`, in the cycle's first instants it shrinks to
 * `[0, phase]`, and exactly on the seam it measures the cycle's closing
 * stretch with the clip sampled unlooped, so reading `duration` does not wrap
 * to the cycle start. A one-shot clip sampled at or before its end uses the
 * same trailing window clamped at zero, and a sample after its end answers
 * zero because the pose is held. A window of zero length, such as a one-shot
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
  if (localTime > clip.duration) return { x: 0, y: 0, z: 0 };
  const t1: number = Math.min(Math.max(localTime, 0), clip.duration);
  return velocityOver(node, clip, Math.max(0, t1 - AutoMovieEngineVelocityDt), t1);
}
