import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanClearance } from "./IHumanClearance";
import type { IHumanInputSpeed } from "./IHumanInputSpeed";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { prepareTravelHumanPart } from "./prepareTravelHumanPart";

/*
 * Whether every pair's room at a span's first second outlasts what the two
 * parts can travel over it, so none is read before its end (Mirtich 1996).
 */
export function prepareClearsHumanSpan(
  body: IAutoMovieMotionHumanBody,
  { pairs, held }: IHumanClearance,
  speeds: readonly IHumanInputSpeed[],
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
): (span: IHumanTravelSpan, rooms: readonly number[]) => boolean {
  const parts: readonly ((span: IHumanTravelSpan) => number)[] = held.map(
    (read: boolean, part: number): ((span: IHumanTravelSpan) => number) =>
      read
        ? prepareTravelHumanPart(body, tracks, speeds, part)
        : (): number => 0,
  );
  return (span: IHumanTravelSpan, rooms: readonly number[]): boolean => {
    const travels: readonly number[] = parts.map(
      (travel: (span: IHumanTravelSpan) => number): number => travel(span),
    );
    return pairs.every(
      ({ part, other }: IHumanClearance.IPair, i: number): boolean =>
        travels[part]! + travels[other]! < rooms[i]!,
    );
  };
}
