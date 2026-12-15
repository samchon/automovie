import { SCENE_FPS } from "../scenes/SCENE_FPS";

/** Include exact contact boundaries and cues between displayed frames. */
export function contactTimes(start: number, end: number, cues: readonly number[]): number[] {
  const times = new Set<number>([start, end]);
  for (const time of cues)
    if (start < time && time < end) times.add(time);
  for (let frame = Math.ceil(start * SCENE_FPS); frame < end * SCENE_FPS; ++frame)
    times.add(frame / SCENE_FPS);
  return [...times].sort((a, b) => a - b);
}
