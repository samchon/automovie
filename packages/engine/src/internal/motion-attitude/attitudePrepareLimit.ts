import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineMotionAttitude } from "../../motion/AutoMovieEngineMotionAttitude";

/**
 * Caps each joint's speed on a window of prepared shortest arcs.
 */
export function attitudePrepareLimit(props: AutoMovieEngineMotionAttitude.ILimit): AutoMovieEngineMotionAttitude.ILimited {
  const step: number = props.step ?? 1 / 240;
  const { start, end, rotations, speeds }: AutoMovieEngineMotionAttitude.ILimit = props;
  // A last span shorter than rounding joins the one before it.
  const spans: number = Math.max(
    1,
    Math.ceil(((end - start) / step) * (1 - Number.EPSILON)),
  );
  const times: number[] = Array.from(
    { length: spans + 1 },
    (_: unknown, k: number): number => (k === spans ? end : start + k * step),
  );
  let current: IAutoMovieQuaternion[] =
    rotations(start).map(AutoMovieEngineQuaternion.copy);
  const between: ((t: number) => IAutoMovieQuaternion[])[] = [];
  const lag: number[] = speeds.map((): number => 0);
  let remaining: number[] = lag;
  for (let k: number = 1; k <= spans; ++k) {
    const behind: number[] = [];
    const next: IAutoMovieQuaternion[] = [];
    const segmentStart: number = times[k - 1]!;
    const duration: number = times[k]! - segmentStart;
    const arcs: ((u: number) => IAutoMovieQuaternion)[] =
      rotations(times[k]!).map(
        (
          asked: IAutoMovieQuaternion,
          joint: number,
        ): ((u: number) => IAutoMovieQuaternion) => {
          const last: IAutoMovieQuaternion = current[joint]!;
          const relative: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(last),
              asked,
            );
          const sign: number = relative.w < 0 ? -1 : 1;
          const gap: number =
            (2 * Math.atan2(
              Math.hypot(relative.x, relative.y, relative.z),
              Math.abs(relative.w),
            )) / AutoMovieEngineQuaternion.DEG2RAD;
          const turn: number = Math.min(gap, speeds[joint]! * duration);
          const delay: number = gap - turn;
          behind.push(delay);
          lag[joint] = Math.max(lag[joint]!, delay);

          // The shortest relative axis turns at a constant rate. The same
          // arc determines both its limited key and every interior read.
          const about: (angle: number) => IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.prepareAxisAngle(relative);
          const signedTurn: number = sign * turn;
          const read = (u: number): IAutoMovieQuaternion =>
            u === 0 || signedTurn === 0
              ? AutoMovieEngineQuaternion.copy(last)
              : AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(
                    last,
                    about(signedTurn * u),
                  ),
                );
          next.push(
            turn < gap ? read(1) : AutoMovieEngineQuaternion.copy(asked),
          );
          return read;
        },
      );
    between.push((t: number): IAutoMovieQuaternion[] => {
      const u: number = (t - segmentStart) / duration;
      return arcs.map(
        (arc: (u: number) => IAutoMovieQuaternion): IAutoMovieQuaternion =>
          arc(u),
      );
    });
    current = next;
    remaining = behind;
  }
  const segment: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      times.length,
      (index: number): number => times[index]!,
      "next",
    );
  const terminal: readonly IAutoMovieQuaternion[] = current;
  return {
    at: (t: number): IAutoMovieQuaternion[] => {
      if (!(start <= t && t <= end))
        return rotations(t).map(AutoMovieEngineQuaternion.copy);
      if (t === end) return terminal.map(AutoMovieEngineQuaternion.copy);
      return between[segment(t)]!(t);
    },
    lag,
    remaining,
  };
}
