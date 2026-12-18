import type { IAutoMovieTrackSeed } from "@automovie/interface";

/**
 * Read `--track <id>@<frame>:<u>:<v>,...`: the output frame and the fractions
 * of the picture, from its top left corner, where each named track starts.
 */
export function readTrackSeeds(text: string): IAutoMovieTrackSeed[] {
  return text.split(",").map((part: string): IAutoMovieTrackSeed => {
    const match: RegExpExecArray | null =
      /^([^@,]+)@(\d+):(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/u.exec(part.trim());
    const frame: number = Number(match?.[2]);
    const u: number = Number(match?.[3]);
    const v: number = Number(match?.[4]);
    if (match === null || !Number.isSafeInteger(frame) || u > 1 || v > 1)
      throw new Error(
        `Render --track "${part}" is not <id>@<frame>:<u>:<v> with u and v from 0 to 1`,
      );
    return { id: match[1]!, frame, u, v };
  });
}
