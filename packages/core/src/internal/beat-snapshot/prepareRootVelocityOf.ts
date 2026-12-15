import {
  IAutoMovieMotion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreVelocityDt } from "../../film/composition/AutoMovieCoreVelocityDt";
import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";
import { prepareMirrorClipTime } from "../keyframes/normalizeClipTime";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic";
import { scale } from "../vectors/vector3";
import type { IAuthoredMotion } from "./IAuthoredMotion";
import { velocityOver } from "./velocityOver";

/**
 * World root velocity of a node playing `clip` at clip-local `localTime`, in
 * metres per second, from a backward difference of the clip's root folded
 * through the node's staged placement.
 *
 * The window ends at `localTime` and spans {@link AutoMovieCoreVelocityDt}
 * where it can. A repeating clip's root can jump at the seam, so the window
 * never crosses it: within a cycle it is the trailing
 * `AutoMovieCoreVelocityDt`, in the cycle's first instants it shrinks to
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
 * @param authored Motion the node plays and its shared root curve.
 * @returns The world velocity reader on clip-local seconds.
 */
export function prepareRootVelocityOf(
  node: IAutoMovieSceneNode,
  authored: IAuthoredMotion,
): (localTime: number) => IAutoMovieVector3 {
  // Each window below is already confined to one leg. Sampling the closed
  // leg keeps its closing key distinct from a repeat's next opening key.
  const clip: IAutoMovieMotion = authored.motion;
  function rootAt(t: number): IAutoMovieVector3 {
    const local: IAutoMovieVector3 | null = authored.translation(t);
    return local === null
      ? node.transform.translation
      : placeTransformedPoint(node.transform, local);
  }
  const duration: number = clip.duration;
  const repeat: boolean = clip.loop === "repeat" && duration > 0;
  const mirror: ReturnType<typeof prepareMirrorClipTime> | null =
    clip.loop === "mirror" && duration > 0
      ? prepareMirrorClipTime(duration)
      : null;
  return (localTime: number): IAutoMovieVector3 => {
    let end: number;
    if (repeat) end = positiveModulo(localTime, duration) || duration;
    else if (mirror !== null && localTime > 0) {
      const { time, reversedFromLeft } = mirror(localTime);
      if (reversedFromLeft)
        return scale(
          velocityOver(rootAt, time, Math.min(duration, time + AutoMovieCoreVelocityDt)),
          -1,
        );
      end = time;
    } else {
      if (localTime > duration) return { x: 0, y: 0, z: 0 };
      end = Math.max(localTime, 0);
    }
    return velocityOver(
      rootAt,
      Math.max(0, end - AutoMovieCoreVelocityDt),
      end,
    );
  };
}
