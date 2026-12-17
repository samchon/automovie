import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISockSample } from "./ISockSample";

/** Read the film keys which bound the material's linear interpolation. */
export function prepareSamples(
  domain: IAutoMovieMotionHumanProp.IIndexedSoftCloth,
  read: IAutoMovieMotionHumanReach.IThreadSock["particles"],
  offset: number,
  cues: readonly number[],
): ISockSample[] {
  const end: number = cues[cues.length - 1]!;
  const step: number = domain.solver.fixedStepDuration;
  const times: Set<number> = new Set(cues);
  for (
    let k: number = Math.floor(offset / step) +
    1;
    k * step < offset + end;
    ++k
  )
    if (k * step > offset) times.add(k * step - offset);
  return [...times].sort((a, b): number => a - b).map((time): ISockSample => {
    const packed: readonly number[] = read(offset + time);
    return {
      time,
      points: domain.mass.map(
        (_, i): IAutoMovieVector3 => ({
          x: packed[3 * i]!,
          y: packed[3 * i + 1]!,
          z: packed[3 * i + 2]!,
        }),
      ),
    };
  });
}
