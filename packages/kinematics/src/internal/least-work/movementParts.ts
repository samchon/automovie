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
import { prepareWayCurves } from "./prepareWayCurves";
import { readsMass } from "./readsMass";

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
  const curvesOver: ReturnType<typeof prepareWayCurves> = prepareWayCurves(
    staging,
    pieces,
    frames,
  );
  return seams.slice(1).flatMap((end: number, index: number) => {
    const part: IAutoMovieMotionInterval = { start: seams[index]!, end };
    const curves = curvesOver(carriedRelations(props, frames, (part.start + part.end) / 2), part);
    if (typeof curves === "string") return [{ ...part, still: false }];
    const moving: readonly IAutoMovieStagedCurve[] = [...curves, ...followed].flatMap((
      curve,
    ) =>
      (curve !== null && changesDuring(curve, part) ? [curve] : []));
    if (rests && moving.length === 0) return [{ ...part, still: true }];
    const cuts: readonly number[] = cutSeconds(curves, part, []);
    const found: IMovementPart[] = [];
    for (const [step, end] of cuts.slice(1).entries()) {
      const start: number = cuts[step]!;
      const still: boolean = rests && !moving.some((curve): boolean => changesDuring(curve, { start, end }));
      const before: IMovementPart | undefined = found.at(-1);
      // Knots within a rest cut nothing.
      if (still && before?.still) found[found.length - 1] = { ...before, end };
      else found.push({ start, end, still });
    }
    return found;
  });
}
