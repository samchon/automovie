import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionFolding } from "../../services/AutoMovieKinematicsMotionFolding";
import { correctCurve } from "./correctCurve";
import { foldCurve } from "./foldCurve";
import { refuseLeastWork } from "./refuseLeastWork";
import { shareKnots } from "./shareKnots";
import { standCurve } from "./standCurve";

/**
 * Fold the corrections into the movement of every body and write each curve with the
 * knots that it needs.
 *
 * Only equal numbers are joined, so the movement does not change and no tolerance is
 * spent. A curve that comes again stays as it is where no correction lies on it.
 */
export function foldMotion({
  pieces,
  corrections,
  demand,
}: AutoMovieKinematicsMotionFolding.IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  if (demand !== null)
    return refuseLeastWork("AutoMovieKinematicsMotionFolding.fold", {
      kind: "unsupported",
      value: demand.unknowns.length,
      expected: "The whole movement",
      reason: "A part of a movement is asked, and what nobody reads is not left out yet.",
      fix: "Ask for everything.",
    });
  const fault: string | null = findFault(pieces, corrections);
  if (fault !== null)
    return refuseLeastWork("AutoMovieKinematicsMotionFolding.fold", {
      kind: "conflict",
      value: corrections.length,
      expected: "Corrections of one body that follow each other, each in the frame of the movement that it lies on",
      reason: fault,
      fix: "Join the corrections that overlap, and state each in the frame of its movement.",
    });
  return { success: true, value: pieces.map((one: IAutoMovieResolvedPieces) => foldBody(one, corrections)) };
}

function foldBody(
  piece: IAutoMovieResolvedPieces,
  corrections: readonly IAutoMovieResolvedPieces[],
): IAutoMovieResolvedPieces {
  const { interval } = piece;
  const own = corrections.flatMap((correction: IAutoMovieResolvedPieces) => {
    const common: IAutoMovieMotionInterval | null = overlap(piece, correction);
    return common === null ? [] : [{ correction, common }];
  });
  const fold = (
    curve: IAutoMovieStagedCurve,
    read: (correction: IAutoMovieResolvedPieces) => IAutoMovieStagedCurve | null,
  ): IAutoMovieStagedCurve | Float64Array => {
    let sum: IAutoMovieStagedCurve = curve;
    for (const { correction, common } of own) {
      const added: IAutoMovieStagedCurve | null = read(correction);
      if (added !== null) sum = correctCurve(sum, added, common);
    }
    return sum.repeats === undefined ? foldCurve(sum) : sum;
  };

  const still: Float64Array = piece.still.slice();
  const coordinates: (IAutoMovieStagedCurve | null)[] = piece.coordinates.map(
    (curve: IAutoMovieStagedCurve | null, index: number): IAutoMovieStagedCurve | null => {
      const moves: boolean = own.some(
        ({ correction }): boolean => correction.coordinates[index] !== null || correction.still[index] !== 0,
      );
      if (curve === null && !moves) return null;
      const folded: IAutoMovieStagedCurve | Float64Array = fold(
        curve ?? standCurve("scalar", [still[index]!], interval),
        (correction: IAutoMovieResolvedPieces): IAutoMovieStagedCurve | null =>
          correction.coordinates[index] ??
          (correction.still[index] === 0 ? null : standCurve("scalar", [correction.still[index]!], correction.interval)),
      );
      if (!(folded instanceof Float64Array)) return folded;
      still[index] = folded[0]!;
      return null;
    },
  );
  const root = (name: "place" | "attitude"): IAutoMovieStagedCurve | null => {
    const curve: IAutoMovieStagedCurve | null = piece[name];
    if (curve === null) return null;
    const folded: IAutoMovieStagedCurve | Float64Array = fold(curve, (one: IAutoMovieResolvedPieces) => one[name]);
    return folded instanceof Float64Array ? standCurve(name, folded, interval) : folded;
  };
  const [place, attitude, ...shared]: (IAutoMovieStagedCurve | null)[] = shareKnots([root("place"), root("attitude"), ...coordinates]);
  return { ...piece, place: place!, attitude: attitude!, coordinates: shared, still };
}

/** Say which correction has no movement to lie on, or lies on another correction. */
function findFault(
  pieces: readonly IAutoMovieResolvedPieces[],
  corrections: readonly IAutoMovieResolvedPieces[],
): string | null {
  for (const [index, correction] of corrections.entries()) {
    const { start, end } = correction.interval;
    const other: IAutoMovieResolvedPieces | undefined = corrections
      .slice(index + 1)
      .find((one: IAutoMovieResolvedPieces): boolean => overlap(one, correction) !== null);
    if (other !== undefined)
      return `Two corrections of body ${correction.body} overlap, from ${start} to ${end} s and from ${other.interval.start} to ${other.interval.end} s.`;
    for (const piece of pieces) {
      if (overlap(piece, correction) === null) continue;
      if (correction.place === null && correction.attitude === null) continue;
      if (piece.holder !== correction.holder)
        return `The correction of body ${correction.body} from ${start} to ${end} s states its root in another frame than the movement.`;
      if ((correction.place !== null && piece.place === null) || (correction.attitude !== null && piece.attitude === null))
        return `The correction of body ${correction.body} from ${start} to ${end} s moves a root that has no curve.`;
    }
  }
  return null;
}

/** Time that two curves of one body have in common, or `null`. */
function overlap(first: IAutoMovieResolvedPieces, second: IAutoMovieResolvedPieces): IAutoMovieMotionInterval | null {
  const start: number = Math.max(first.interval.start, second.interval.start);
  const end: number = Math.min(first.interval.end, second.interval.end);
  return first.body === second.body && start < end ? { start, end } : null;
}
