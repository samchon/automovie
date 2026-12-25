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
import { changesDuring } from "../mass-movement/changesDuring";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import type { IMovementPart } from "./IMovementPart";
import { carriedRelations } from "./carriedRelations";
import { cutSeconds } from "./cutSeconds";
import { readsMass } from "./readsMass";
import { wayCurves } from "./wayCurves";

/**
 * Cut a time where what a statement compares is not smooth, and tell where it stands still.
 *
 * The cuts are the knots on the ways to its frames, the moments that it names and the knots of
 * the curves that it follows or on which a frame of another movement lies. A common mass also
 * changes where a relation begins or ends or shifts who leads. A way that cannot be told cuts
 * nothing here and counts as moving, and whoever reads it says why.
 *
 * @param bounds What is asked. Bounds that follow a curve are no rest.
 */
export function movementParts(
  props: AutoMovieKinematicsBaseChecking.IProps,
  one: IAutoMovieResolvedStatement,
  frames: readonly IAutoMovieResolvedFrame[],
  followed: readonly (IAutoMovieStagedCurve | null)[],
  bounds: Iterable<IMeasureBounds>,
  interval: IAutoMovieMotionInterval,
): readonly IMovementPart[] {
  const { staging, schedule, pieces, tracks = [] } = props;
  if (interval.start === interval.end)
    return [{ start: interval.start, end: interval.end, still: true }];
  const secondsOf = ({ moments }: IAutoMovieResolvedStatement): number[] => Array.from(
    moments,
    (moment: number): number => schedule.seconds[moment]!,
  );
  const others: readonly number[] = trackKnots(tracks, frames);
  const seams: readonly number[] = cutSeconds(followed, interval, [
    ...pieces.flatMap((piece: IAutoMovieResolvedPieces): number[] => [piece.interval.start, piece.interval.end]),
    ...secondsOf(one),
    ...others,
    ...(frames.some(readsMass)
      ? [
          ...schedule.phases.flatMap((
            phase: IAutoMovieResolvedPhase,
          ): number[] => [phase.interval.start, phase.interval.end]),
          ...staging.statements.filter(({ statement }): boolean => statement.type === "relation").flatMap(secondsOf),
        ]
      : []),
  ]);
  const rests: boolean = others.length === 0 &&
    [...bounds].every(({ least, most }): boolean => [least, most].every(
      (bound): boolean => bound === null || bound.cuts.length === 0,
    ));
  return seams.slice(1).flatMap((end: number, index: number) => {
    const part: IAutoMovieMotionInterval = { start: seams[index]!, end };
    const curves = wayCurves(
      staging,
      pieces,
      carriedRelations(props, frames, (part.start + part.end) / 2),
      frames,
      part,
    );
    if (typeof curves === "string") return [{ ...part, still: false }];
    if (
      rests &&
      [...curves, ...followed].every(
        (curve): boolean => curve === null || !changesDuring(curve, part),
      )
    )
      return [{ ...part, still: true }];
    const cuts: readonly number[] = cutSeconds(curves, part, []);
    return cuts.slice(1).map((next: number, step: number): IMovementPart => ({
      start: cuts[step]!,
      end: next,
      still: false,
    }));
  });
}
