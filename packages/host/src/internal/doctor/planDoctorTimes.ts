import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import { DOCTOR_FRAME_LIMIT } from "./DOCTOR_FRAME_LIMIT";
import type { IDoctorTimes } from "./IDoctorTimes";

/**
 * Choose the frames of a scene that its own declarations make worth inspecting.
 *
 * These are the first and the last frame and, for every moment that the scene
 * names (an action's event, a played cue, a named instant, the beginning and
 * the end of a shot), the first frame that shows it. When there are more than
 * `limit`, the frames are taken evenly from them, always with the first and the
 * last one.
 *
 * @param scene The prepared scene.
 * @param frames The seconds of all its frames, in order.
 * @param limit The most frames to choose, at least two.
 */
export function planDoctorTimes(
  scene: Pick<
    IAutoMovieRenderDrawScene,
    "actionEvents" | "playedCues" | "instants" | "cut"
  >,
  frames: readonly number[],
  limit: number = DOCTOR_FRAME_LIMIT,
): IDoctorTimes {
  if (frames.length === 0) return { seconds: [0], omitted: 0 };
  const last: number = frames.length - 1;
  const moments: number[] = [
    ...(scene.actionEvents ?? []).map(({ seconds }): number => seconds),
    ...(scene.playedCues ?? []).map(({ globalTime }): number => globalTime),
    ...(scene.instants ?? []).map(({ seconds }): number => seconds),
    ...(scene.cut?.entries ?? []).flatMap(({ start, played }): number[] => [
      start,
      start + played,
    ]),
  ].sort((a: number, b: number): number => a - b);
  const chosen: number[] = [0];
  let index: number = 0;
  for (const moment of moments) {
    while (index < last && frames[index]! < moment) ++index;
    if (index !== chosen.at(-1)) chosen.push(index);
  }
  if (chosen.at(-1) !== last) chosen.push(last);
  const kept: number[] =
    chosen.length <= limit
      ? chosen
      : Array.from(
          { length: limit },
          (_: unknown, at: number): number =>
            chosen[Math.round((at * (chosen.length - 1)) / (limit - 1))]!,
        );
  return {
    seconds: kept.map((frame: number): number => frames[frame]!),
    omitted: chosen.length - kept.length,
  };
}
