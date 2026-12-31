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
import { changesDuringFrom } from "../mass-movement/changesDuringFrom";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import type { IMovementPart } from "./IMovementPart";
import { carryingFrame } from "./carryingFrame";
import { carriedRelations } from "./carriedRelations";
import { cutSeconds } from "./cutSeconds";
import { movementIndex } from "./movementIndex";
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
  const { byBody } = movementIndex(props);
  const hasMass: boolean = frames.some(readsMass);
  const relevantPieces: readonly IAutoMovieResolvedPieces[] = hasMass
    ? pieces
    : collectRelevantPieces(staging, frames, byBody);
  const others: readonly number[] = trackKnots(tracks, frames);
  const seams: readonly number[] = cutSeconds(followed, interval, [
    // A link follows its body up to the second at which it comes off, so that its way changes there.
    ...relevantPieces.flatMap(({ interval: { start, end }, parted = [] }: IAutoMovieResolvedPieces): number[] =>
      [start, end, ...parted.map(({ place }): number => place.times[0]!)]),
    ...secondsOf(one),
    ...others,
    ...(hasMass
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
    byBody,
    props.prepared?.weigh,
  );
  return seams.slice(1).flatMap((end: number, index: number) => {
    const part: IAutoMovieMotionInterval = { start: seams[index]!, end };
    const curves = curvesOver(
      hasMass ? carriedRelations(props, frames, (part.start + part.end) / 2) : [],
      part,
    );
    if (typeof curves === "string") return [{ ...part, still: false }];
    if (!rests) {
      const cuts: readonly number[] = cutSeconds(curves, part, []);
      const found: IMovementPart[] = new Array<IMovementPart>(Math.max(0, cuts.length - 1));
      for (let step: number = 0; step + 1 < cuts.length; ++step)
        found[step] = { start: cuts[step]!, end: cuts[step + 1]!, still: false };
      return found;
    }
    const moving: IAutoMovieStagedCurve[] = [];
    for (let i: number = 0; i < curves.length; ++i) {
      const curve: IAutoMovieStagedCurve | null = curves[i]!;
      if (curve !== null && changesDuring(curve, part)) moving.push(curve);
    }
    for (let i: number = 0; i < followed.length; ++i) {
      const curve: IAutoMovieStagedCurve | null = followed[i]!;
      if (curve !== null && changesDuring(curve, part)) moving.push(curve);
    }
    if (moving.length === 0) return [{ ...part, still: true }];
    const cuts: readonly number[] = cutSeconds(curves, part, []);
    const cursors: Int32Array = new Int32Array(moving.length);
    const found: IMovementPart[] = [];
    for (let step: number = 0; step + 1 < cuts.length; ++step) {
      const start: number = cuts[step]!;
      const cutEnd: number = cuts[step + 1]!;
      let moved: boolean = false;
      for (let i: number = 0; i < moving.length; ++i) {
        if (changesDuringFrom(moving[i]!, start, cutEnd, cursors, i)) {
          moved = true;
          break;
        }
      }
      const still: boolean = !moved;
      const before: IMovementPart | undefined = found.at(-1);
      // Knots within a rest cut nothing.
      if (still && before?.still) found[found.length - 1] = { ...before, end: cutEnd };
      else found.push({ start, end: cutEnd, still });
    }
    return found;
  });
}

function collectRelevantPieces(
  staging: AutoMovieKinematicsBaseChecking.IProps["staging"],
  frames: readonly IAutoMovieResolvedFrame[],
  byBody: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
): readonly IAutoMovieResolvedPieces[] {
  const bodies: Set<number> = new Set();
  const stack: IAutoMovieResolvedFrame[] = [...frames];
  while (stack.length > 0) {
    const frame: IAutoMovieResolvedFrame = stack.pop()!;
    if (frame.type === "fixed") {
      if (frame.body >= 0) bodies.add(frame.body);
      continue;
    }
    if (
      frame.type === "loose" ||
      frame.rule.type === "held" ||
      frame.rule.type === "delayed" ||
      frame.rule.type === "base"
    )
      continue;
    if (frame.rule.type === "projected")
      for (const body of frame.bodies) if (body >= 0) bodies.add(body);
    for (const child of frame.of) stack.push(child);
  }
  const relevant: IAutoMovieResolvedPieces[] = [];
  for (const body of bodies) {
    const own: readonly IAutoMovieResolvedPieces[] | undefined = byBody.get(body);
    if (own === undefined) continue;
    for (let i: number = 0; i < own.length; ++i) {
      const piece: IAutoMovieResolvedPieces = own[i]!;
      relevant.push(piece);
      if (piece.holder >= 0) {
        const holder = carryingFrame(staging, piece.holder, body);
        if (holder !== null && holder.body >= 0) bodies.add(holder.body);
      }
    }
  }
  return relevant;
}
