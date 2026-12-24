import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { trackKnots } from "../frame-reading/trackKnots";
import { carriedRelations } from "./carriedRelations";
import { cutSeconds } from "./cutSeconds";
import { readsMass } from "./readsMass";
import { wayCurves } from "./wayCurves";

/**
 * List both ends of a time and the seconds between them at which what a statement compares
 * is not smooth.
 *
 * They are the knots on the ways to its frames, the moments that it names and the knots of
 * the curves that it follows or on which a frame of another movement lies. A common mass also
 * changes where a relation begins or ends or shifts who leads. A way that cannot be told cuts
 * nothing here, and whoever bounds it says why.
 */
export function movementCuts(
  props: AutoMovieKinematicsBaseChecking.IProps,
  one: IAutoMovieResolvedStatement,
  frames: readonly IAutoMovieResolvedFrame[],
  followed: readonly (IAutoMovieStagedCurve | null)[],
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  const { staging, schedule, pieces, tracks = [] } = props;
  const secondsOf = ({ moments }: IAutoMovieResolvedStatement): number[] => Array.from(
    moments,
    (moment: number): number => schedule.seconds[moment]!,
  );
  const seams: readonly number[] = cutSeconds(followed, interval, [
    ...pieces.flatMap((piece: IAutoMovieResolvedPieces): number[] => [piece.interval.start, piece.interval.end]),
    ...secondsOf(one),
    ...trackKnots(tracks, frames),
    ...(frames.some(readsMass)
      ? [
          ...schedule.phases.flatMap((
            phase: IAutoMovieResolvedPhase,
          ): number[] => [phase.interval.start, phase.interval.end]),
          ...staging.statements.filter(({ statement }): boolean => statement.type === "relation").flatMap(secondsOf),
        ]
      : []),
  ]);
  const cuts: number[] = [seams[0]!];
  for (let index: number = 1; index < seams.length; ++index) {
    const part: IAutoMovieMotionInterval = {
      start: seams[index - 1]!,
      end: seams[index]!,
    };
    const curves = wayCurves(
      staging,
      pieces,
      carriedRelations(props, frames, (part.start + part.end) / 2),
      frames,
      part,
    );
    cuts.push(
      ...cutSeconds(typeof curves === "string" ? [] : curves, part, []).slice(1),
    );
  }
  return cuts;
}
