import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionFolding } from "../../services/AutoMovieKinematicsMotionFolding";
import { standCurve } from "../curve-writing/standCurve";
import { groupPieces } from "../piece-joining/groupPieces";
import { indexOverlays } from "../piece-joining/indexOverlays";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { correctCurves } from "./correctCurves";
import { foldCurve } from "./foldCurve";
import { meetsCorrection } from "./meetsCorrection";
import { projectionWarning } from "./projectionWarning";
import { refuseLeastWork } from "./refuseLeastWork";
import { repeatCurve } from "./repeatCurve";
import { shareKnots } from "./shareKnots";
import { unitAttitude } from "./unitAttitude";

/**
 * Fold the corrections into the movement of every body and write each curve with the
 * knots that it needs.
 *
 * Joining equal numbers is exact. Re-projecting a damaged root rotation uses
 * the angular tolerance. What the demand names at no time takes no correction: a root keeps its curves,
 * because a body is somewhere at every second, and a coordinate has none and keeps the
 * value with which its body begins.
 *
 * A curve that stays as it is keeps its identity, and so does a body with such curves alone.
 */
export function foldMotion({
  pieces,
  corrections,
  demand,
  tolerance,
  last = false,
  replay,
}: AutoMovieKinematicsMotionFolding.IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const byBody = indexBodies(corrections);
  const fault: string | null = findFault(pieces, corrections, byBody);
  if (fault !== null)
    return refuseLeastWork("AutoMovieKinematicsMotionFolding.fold", {
      kind: "conflict",
      value: corrections.length,
      expected: "Corrections of one body that follow each other or move unlike joints, each in the frame of the movement that it lies on",
      reason: fault,
      fix: "Join the corrections that change one number at one time, and state each in the frame of its movement.",
    });
  const read = readOf(demand);
  const warnings: StagedFinding[] = [];
  return {
    success: true,
    value: pieces.map((one: IAutoMovieResolvedPieces, index) =>
      foldBody(
        one,
        byBody.get(one.body)?.(one.interval).sort(indexOverlays.byPriority).map((
          { piece },
        ) => piece) ?? [],
        read(one.body),
        last,
        replay,
        tolerance.angle,
        index,
        warnings,
      ),
    ),
    ...(warnings.length ? { warnings } : {}),
  };
}

/** What is read of a body at some time. */
interface IRead {
  readonly root: boolean;
  readonly coordinate: (number: number) => boolean;
}

function readOf(
  demand: AutoMovieKinematicsMotionFolding.IProps["demand"],
): (body: number) => IRead {
  const all: IRead = { root: true, coordinate: () => true };
  const none: IRead = { root: false, coordinate: () => false };
  if (demand === null) return () => all;
  const byBody: Map<number, { root: boolean; coordinates: Set<number> }> = new Map();
  for (const { unknown: { body, root, coordinates } } of demand.unknowns) {
    let own = byBody.get(body);
    if (own === undefined)
      byBody.set(body, own = { root, coordinates: new Set() });
    own.root ||= root;
    for (const coordinate of coordinates) own.coordinates.add(coordinate);
  }
  return (body) => {
    const own = byBody.get(body);
    return own === undefined
      ? none
      : { root: own.root, coordinate: (number) => own.coordinates.has(number) };
  };
}

function foldBody(
  piece: IAutoMovieResolvedPieces,
  corrections: readonly IAutoMovieResolvedPieces[],
  read: IRead,
  last: boolean,
  replay: AutoMovieKinematicsMotionFolding.IProps["replay"],
  angle: number,
  index: number,
  warnings: StagedFinding[],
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
    const sum = correctCurves(curve, own.flatMap(({ correction, common }) => {
      const added: IAutoMovieStagedCurve | null = partOf(correction);
      return added === null ? [] : [{ curve: added, interval: common }];
    }));
    return sum.repeats === undefined ? foldCurve(sum, replay) : sum;
  };

  let still: Float64Array = piece.still;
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
      if (!Object.is(still[index], folded[0])) {
        if (still === piece.still) still = piece.still.slice();
        still[index] = folded[0]!;
      }
      return null;
    },
  );
  const root = (name: "place" | "attitude"): IAutoMovieStagedCurve | null => {
    const curve: IAutoMovieStagedCurve | null = piece[name];
    if (curve === null || !read.root) return curve;
    const warn = (start: number, end: number): void => {
      warnings.push(projectionWarning("AutoMovieKinematicsMotionFolding.fold", index, angle, start, end));
    };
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
          if (!(norm > 1e-12)) warn(interval.start, interval.end);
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
    return once(
      name === "attitude" && hasCorrection ? unitAttitude(folded, angle, warn) : folded,
    );
  };
  const [place, attitude, ...shared]: (IAutoMovieStagedCurve | null)[] = shareKnots(
    [root("place"), root("attitude"), ...coordinates],
  );
  if (
    place === piece.place && attitude === piece.attitude &&
    shared.every((curve, index) => curve === piece.coordinates[index]) &&
    still === piece.still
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

/** Keep input priority for both the first conflict witness and the addition order. */
function indexBodies(pieces: readonly IAutoMovieResolvedPieces[]) {
  return new Map(
    [...groupPieces(pieces)].map(([body, list]) => [body, indexOverlays(list)]),
  );
}

/** Say which correction has no movement to lie on, or changes what another one changes. */
function findFault(
  pieces: readonly IAutoMovieResolvedPieces[],
  corrections: readonly IAutoMovieResolvedPieces[],
  byBody: ReturnType<typeof indexBodies>,
): string | null {
  const cursor: Map<number, number> = new Map();
  let moved: ReturnType<typeof indexBodies> | undefined;
  for (const correction of corrections) {
    const index = cursor.get(correction.body) ?? 0;
    cursor.set(correction.body, index + 1);
    const { start, end } = correction.interval;
    const own = byBody.get(correction.body)!(correction.interval);
    for (const { priority, piece: other } of own.sort(
      indexOverlays.byPriority,
    )) {
      if (priority <= index) continue;
      if (meetsCorrection(other, correction))
        return `Two corrections of body ${correction.body} change one number at one time, from ${start} to ${end} s and from ${other.interval.start} to ${other.interval.end} s.`;
    }
    if (correction.place === null && correction.attitude === null) continue;
    moved ??= indexBodies(pieces);
    for (
      const { piece } of
      moved.get(correction.body)?.(correction.interval).sort(indexOverlays.byPriority) ??
      []
    ) {
      if (overlap(piece, correction) === null) continue;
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
