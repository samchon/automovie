import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionFolding } from "../../services/AutoMovieKinematicsMotionFolding";
import { correctCurve } from "./correctCurve";
import { foldCurve } from "./foldCurve";
import { meetsCorrection } from "./meetsCorrection";
import { refuseLeastWork } from "./refuseLeastWork";
import { repeatCurve } from "./repeatCurve";
import { shareKnots } from "./shareKnots";
import { unitAttitude } from "./unitAttitude";
import { standCurve } from "../curve-writing/standCurve";

/**
 * Fold the corrections into the movement of every body and write each curve with the
 * knots that it needs.
 *
 * Only equal numbers are joined, so the movement does not change and no tolerance is
 * spent. What the demand names at no time takes no correction: a root keeps its curves,
 * because a body is somewhere at every second, and a coordinate has none and keeps the
 * value with which its body begins.
 *
 * A curve that stays as it is keeps its identity, and so does a body with such curves alone.
 */
export function foldMotion({
  pieces,
  corrections,
  demand,
  last = false,
}: AutoMovieKinematicsMotionFolding.IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const fault: string | null = findFault(pieces, corrections);
  if (fault !== null)
    return refuseLeastWork("AutoMovieKinematicsMotionFolding.fold", {
      kind: "conflict",
      value: corrections.length,
      expected: "Corrections of one body that follow each other or move unlike joints, each in the frame of the movement that it lies on",
      reason: fault,
      fix: "Join the corrections that change one number at one time, and state each in the frame of its movement.",
    });
  return {
    success: true,
    value: pieces.map((one: IAutoMovieResolvedPieces) =>
      foldBody(one, corrections, readOf(demand, one), last),
    ),
  };
}

/** What is read of a body at some time. */
interface IRead {
  readonly root: boolean;
  readonly coordinate: (number: number) => boolean;
}

function readOf(
  demand: AutoMovieKinematicsMotionFolding.IProps["demand"],
  { body }: IAutoMovieResolvedPieces,
): IRead {
  if (demand === null) return { root: true, coordinate: (): boolean => true };
  const own = demand.unknowns.filter(({ unknown }): boolean => unknown.body === body).map(
    ({ unknown }) => unknown,
  );
  const coordinates: ReadonlySet<number> = new Set(
    own.flatMap((one): number[] => Array.from(one.coordinates)),
  );
  return {
    root: own.some(({ root }): boolean => root),
    coordinate: (number: number): boolean => coordinates.has(number),
  };
}

function foldBody(
  piece: IAutoMovieResolvedPieces,
  corrections: readonly IAutoMovieResolvedPieces[],
  read: IRead,
  last: boolean,
): IAutoMovieResolvedPieces {
  const { interval } = piece;
  const once = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve => (last
    ? repeatCurve(curve)
    : curve);
  const own = corrections.flatMap((correction: IAutoMovieResolvedPieces) => {
    const common: IAutoMovieMotionInterval | null = overlap(piece, correction);
    return common === null ? [] : [{ correction, common }];
  });
  const fold = (
    curve: IAutoMovieStagedCurve,
    partOf: (
      correction: IAutoMovieResolvedPieces,
    ) => IAutoMovieStagedCurve | null,
  ): IAutoMovieStagedCurve | Float64Array => {
    let sum: IAutoMovieStagedCurve = curve;
    for (const { correction, common } of own) {
      const added: IAutoMovieStagedCurve | null = partOf(correction);
      if (added !== null) sum = correctCurve(sum, added, common);
    }
    return sum.repeats === undefined ? foldCurve(sum) : sum;
  };

  const still: Float64Array = piece.still.slice();
  const coordinates: (IAutoMovieStagedCurve | null)[] = piece.coordinates.map(
    (
      curve: IAutoMovieStagedCurve | null,
      index: number,
    ): IAutoMovieStagedCurve | null => {
      if (!read.coordinate(index)) return null;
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
      if (!(folded instanceof Float64Array)) return once(folded);
      still[index] = folded[0]!;
      return null;
    },
  );
  const root = (name: "place" | "attitude"): IAutoMovieStagedCurve | null => {
    const curve: IAutoMovieStagedCurve | null = piece[name];
    if (curve === null || !read.root) return curve;
    const hasCorrection: boolean = own.some(
      ({ correction }) => correction[name] !== null,
    );
    const folded: IAutoMovieStagedCurve | Float64Array = fold(
      curve,
      (one: IAutoMovieResolvedPieces) => one[name],
    );
    if (folded instanceof Float64Array) {
      if (name === "attitude" && hasCorrection) {
        const norm: number = AutoMovieGeometryMath.hypot(
          folded[0]!,
          folded[1]!,
          folded[2]!,
          folded[3]!,
        );
        // Dimensionless unit-quaternion drift threshold (1e-6) above which summed constant attitudes are re-normalized; 1e-12 (~4,000 binary64 ULPs) guards division by a degenerate near-zero quaternion.
        if (Math.abs(norm - 1) > 1e-6) {
          const unit: Float64Array = norm > 1e-12
            ? Float64Array.of(
                folded[0]! / norm,
                folded[1]! / norm,
                folded[2]! / norm,
                folded[3]! / norm,
              )
            : Float64Array.of(0, 0, 0, 1);
          return standCurve(name, unit, interval);
        }
      }
      return standCurve(name, folded, interval);
    }
    return once(name === "attitude" && hasCorrection ? unitAttitude(folded) : folded);
  };
  const [place, attitude, ...shared]: (IAutoMovieStagedCurve | null)[] = shareKnots(
    [root("place"), root("attitude"), ...coordinates],
  );
  if (
    place === piece.place && attitude === piece.attitude &&
    shared.every((curve, index) => curve === piece.coordinates[index]) &&
    still.every((value, index) => Object.is(value, piece.still[index]))
  )
    return piece;
  return {
    ...piece,
    place: place!,
    attitude: attitude!,
    coordinates: shared,
    still,
  };
}

/** Say which correction has no movement to lie on, or changes what another one changes. */
function findFault(
  pieces: readonly IAutoMovieResolvedPieces[],
  corrections: readonly IAutoMovieResolvedPieces[],
): string | null {
  for (const [index, correction] of corrections.entries()) {
    const { start, end } = correction.interval;
    const other: IAutoMovieResolvedPieces | undefined = corrections
      .slice(index + 1)
      .find((one: IAutoMovieResolvedPieces): boolean => meetsCorrection(one, correction));
    if (other !== undefined)
      return `Two corrections of body ${correction.body} change one number at one time, from ${start} to ${end} s and from ${other.interval.start} to ${other.interval.end} s.`;
    for (const piece of pieces) {
      if (overlap(piece, correction) === null) continue;
      if (correction.place === null && correction.attitude === null) continue;
      if (piece.holder !== correction.holder)
        return `The correction of body ${correction.body} from ${start} to ${end} s states its root in another frame than the movement.`;
      if (
        (correction.place !== null &&
        piece.place === null) ||
        (correction.attitude !== null &&
        piece.attitude === null)
      )
        return `The correction of body ${correction.body} from ${start} to ${end} s moves a root that has no curve.`;
    }
  }
  return null;
}

/** Time that two curves of one body have in common, or `null`. */
function overlap(
  first: IAutoMovieResolvedPieces,
  second: IAutoMovieResolvedPieces,
): IAutoMovieMotionInterval | null {
  const start: number = Math.max(first.interval.start, second.interval.start);
  const end: number = Math.min(first.interval.end, second.interval.end);
  return first.body === second.body && start < end ? { start, end } : null;
}
