import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionInterval,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BEARING_TRANSLATION_ZERO as ZERO } from "./HUMAN_BEARING_TRANSLATION_ZERO";
import { prepareFindPreparedSegment } from "../prepared-track-sampling/prepareFindPreparedSegment";

/** Read the world root cells and fixed direct joints spanning a bearing window. */
export function prepareHumanBearingTranslation(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  window: IAutoMovieMotionInterval,
  offset: number,
  pose?: IAutoMoviePose,
): IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined {
  const { start, end } = window;
  let root: IAutoMovieMotionHumanPreparedRoot | undefined;
  const joints: Set<AutoMovieHumanoidBone> = new Set();
  for (const track of tracks) {
    // The last pose writer runs independently of its track's active interval.
    if (track.type === "posture" &&
        (track.placed !== undefined || track.preparePlaced !== undefined))
      return undefined;
    if (
      track.end <= Math.max(start, track.start) ||
      track.start >= end ||
      track.type === "prop"
    )
      continue;
    if (
      track.start > start ||
      track.end < end ||
      track.weight !== undefined ||
      track.mask !== undefined ||
      track.source !== undefined
    )
      return undefined;
    if (
      track.type === "joint" &&
      track.blend === "replace" &&
      track.transition !== true &&
      track.angles.width === 3 &&
      fixed(track.angles)
    ) {
      joints.add(track.bone);
      continue;
    }
    if (
      track.type !== "root" ||
      root !== undefined ||
      track.blend === "add" ||
      track.input !== undefined ||
      track.position.width !== 3 ||
      track.rotation.width !== 4 ||
      !fixed(track.rotation)
    )
      return undefined;
    root = track;
  }
  if (root === undefined || pose?.joints.some(({ bone }): boolean => !joints.has(bone)))
    return undefined;
  return bearingCells(root.position, window, offset);
}

/** Read every represented root cell with a nonempty overlap with the window. */
function bearingCells(
  curve: IAutoMovieMotionHumanPreparedCurve,
  { start, end }: IAutoMovieMotionInterval,
  offset: number,
): IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined {
  const { times, degree, coefficients, minimumJerk }: IAutoMovieMotionHumanPreparedCurve = curve;
  if (times.length === 1 || end <= times[0]! || times.at(-1)! <= start)
    return { cells: [{ origin: 0, linear: ZERO, quadratic: ZERO }] };
  if (start < times[0]! || times.at(-1)! < end ||
      (times.length !== 2 && minimumJerk !== true))
    return undefined;
  const stride: number = degree + 1;
  const cells: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell[] = [];
  const firstIndex: number = prepareFindPreparedSegment(curve)(start);
  for (let i: number = firstIndex; i + 1 < times.length && times[i]! < end; ++i) {
    const cellOffset: number = i * 3 * stride;
    const values: readonly number[] = coefficients.slice(
      cellOffset,
      cellOffset + 3 * stride,
    );
    const origin: number = offset + times[i]!;
    if (!Number.isFinite(origin) || values.some((value): boolean => !Number.isFinite(value)))
      return undefined;
    function term(power: number): IAutoMovieVector3 {
      return degree < power
        ? ZERO
        : {
            x: values[power]!,
            y: values[stride + power]!,
            z: values[2 * stride + power]!,
          };
    }
    const linear: IAutoMovieVector3 = term(1);
    const quadratic: IAutoMovieVector3 = term(2);
    if (minimumJerk === true && degree === 5 &&
        AutoMovieEngineVector3.equals(linear, ZERO) && AutoMovieEngineVector3.equals(quadratic, ZERO)) {
      const stop: number = offset + times[i + 1]!;
      if (!Number.isFinite(stop) || stop <= origin) return undefined;
      cells.push({
        origin,
        linear,
        quadratic,
        minimumJerk: {
          end: stop,
          position: term(0),
          terms: [term(3), term(4), term(5)],
        },
      });
    } else {
      if (times.length !== 2 || values.some((value, index): boolean => index % stride > 2 && value !== 0))
        return undefined;
      cells.push({ origin, linear, quadratic });
    }
  }
  const [first, ...following] = cells;
  return first === undefined ? undefined : { cells: [first, ...following] };
}

/** Fixed terms and equal values at every key hold a vector or root attitude. */
function fixed({
  times, width, degree, coefficients, origins,
}: IAutoMovieMotionHumanPreparedCurve): boolean {
  if (times.length === 1) return true;
  const stride: number = degree + 1;
  const cellWidth: number = (width === 4 ? 3 : width) * stride;
  return (
    coefficients.every((value, index): boolean =>
      value === (index % stride === 0 ? coefficients[index % cellWidth] : 0),
    ) &&
    (width !== 4 || origins?.every((value, index): boolean => value === origins[index % 4]) === true)
  );
}
