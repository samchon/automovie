import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { saccadeSeconds } from "../human-layers/saccadeSeconds";
import type { IFaceSource } from "./IFaceSource";
import type { IGazeShift } from "./IGazeShift";

/**
 * Find the shifts of gaze of a performer whose blinks follow them, in time
 * order: one to each target that an action or a gaze alternation leads the gaze
 * to, and one back from the last of them.
 *
 * @param source The performer's face.
 * @param interval The film's interval.
 * @param read The performer as the actions state them, null where they are absent.
 */
export function findGazeShifts(
  { eyes, led }: Pick<IFaceSource, "eyes" | "led">,
  interval: IAutoMovieMotionInterval,
  read: (instant: Reader.IInstant) => Pick<Reader.ISubject, "bones"> | null,
): readonly IGazeShift[] {
  if (!eyes.some(({ coupled, held }) => coupled || held > 0)) return [];

  /** The line of sight against the body, so that a turn of the whole body is no shift. */
  function sight(
    second: number,
    side: "left" | "right",
  ): IAutoMovieVector3 | null {
    const at: number = Math.min(interval.end, Math.max(interval.start, second));
    const bones = read({
      filmSecond: at,
      side: at === interval.start
        ? "right"
        : at === interval.end
          ? "left"
          : side,
    })?.bones;
    if (!bones) return null;
    const [left, right] = (["leftEye", "rightEye"] as const).map((eye) =>
      Q.rotateVector(bones[Index[eye]]!.worldRotation, { x: 0, y: 0, z: 1 }),
    );
    return V.add(left!, right!);
  }
  /** Degrees between the lines of sight at two seconds. */
  function turned(from: number, to: number): number {
    const a: IAutoMovieVector3 | null = sight(from, "left");
    const b: IAutoMovieVector3 | null = sight(to, "right");
    return a && b
      ? Math.atan2(V.length(V.cross(a, b)), V.dot(a, b)) / Q.DEG2RAD
      : 0;
  }

  const shifts: IGazeShift[] = [];
  for (const { start, end, arrival } of led) {
    const rest: number = (start + end) / 2;
    const there: number = turned(start, Math.min(rest, start + FOLLOWED));
    shifts.push({
      onset: arrival === undefined ? start : arrival - saccadeSeconds(there),
      degrees: there,
    });
    // The shift to the next target is that target's own.
    if (led.some((next) => next.start <= end && next.end > end)) continue;
    const back: number = turned(Math.max(rest, end - FOLLOWED), end);
    shifts.push({ onset: end - saccadeSeconds(back), degrees: back });
  }
  return shifts.sort((a, b) => a.onset - b.onset);
}

/**
 * Seconds within which the head has followed the eyes: a look turns it over 0.15
 * seconds and 0.004 more for each degree, half a second for the widest turn.
 */
const FOLLOWED: number = 0.5;
