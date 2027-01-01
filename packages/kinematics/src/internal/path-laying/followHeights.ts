import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometrySurfaceGroundOperations,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieWorkObserver } from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { withPoseScratch } from "../pose-solve/withPoseScratch";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IWayMetres } from "./IWayMetres";
import type { IWayPart } from "./IWayPart";
import { fitSpline } from "./fitSpline";
import { measureWay } from "./measureWay";
import { tellWay } from "./tellWay";

/**
 * Lift a way over a ground, and keep the height over it that is there at the begin.
 *
 * The ground is read once, at places as far apart as the length of the body asks, and one
 * spline goes through the heights. A form of the ground that is shorter than the body is
 * bridged by it, so the way does not dip into it. The level places stay as they are. Each
 * height is that of the first ground that is there. Where none is, the first one goes on by
 * its own rule.
 *
 * @param corners Parameters at which the direction may jump. A height bends there as well.
 * @param findings Gets where the way leaves every ground.
 * @param work Charged the outlines at each place before its height is read, and each spline.
 *
 * @reference [C. de Boor, A Practical Guide to Splines (Springer, rev. ed., 2001), Ch. 4]: piecewise cubic spline interpolation through sampled ground-surface elevation knots.
 */
export function followHeights(
  place: IWayPart,
  heights: AutoMovieKinematicsPathLaying.IHeights,
  corners: readonly number[],
  findings: StagedFinding[],
  tolerance: number,
  work?: IAutoMovieWorkObserver,
): IWayPart {
  return withPoseScratch(work, (allocate) =>
    liftPlace(place, heights, corners, findings, tolerance, work, allocate));
}

function liftPlace(
  place: IWayPart,
  { grounds, span }: AutoMovieKinematicsPathLaying.IHeights,
  corners: readonly number[],
  findings: StagedFinding[],
  tolerance: number,
  work: IAutoMovieWorkObserver | undefined,
  allocate: (size: number) => Float64Array,
): IWayPart {
  const fields = grounds.map(({ rule, boundary, holes }) => ({
    read: AutoMovieGeometrySurfaceGroundOperations.prepareSurfaceGround({
      height: rule,
    }),
    rings: [boundary, ...holes].map((ring) =>
      ring.map(({ x, z }) => ({ x, y: z })),
    ),
  }));
  /** Edges of all outlines, which one place can be compared with. */
  const edges: number = fields.reduce(
    (sum, { rings }) => rings.reduce((count, ring) => count + ring.length, sum),
    0,
  );
  const own: Float64Array = allocate(place.coefficients.length);
  own.set(place.coefficients);
  const level: Float64Array = allocate(own.length);
  for (let index: number = 0; index < own.length; ++index)
    level[index] = Math.floor(index / 4) % 3 === 1 ? 0 : own[index]!;
  const curve: IAutoMovieStagedCurve = {
    kind: "place",
    width: 3,
    times: Float64Array.from(place.times),
    coefficients: level,
  };
  // Keep the length-based sampling density, and bound each parameter step by its peak speed.
  const { metres }: IWayMetres = measureWay(curve, tolerance, work);
  const spots: ISpot[] = [];
  let left: number | null = null;
  const pass = (piece: number, at: number): void => {
    work?.debit("operations", 1 + edges);
    const [x, z]: readonly number[] = [0, 2].map((c) =>
      AutoMovieGeometryCubicPieceOperations.cubicValue(
        own,
        4 * (3 * piece + c),
        at - place.times[piece]!,
      ),
    );
    const under = fields.find(({ rings }): boolean => {
      const [outer, ...inner]: readonly number[] = rings.map((ring) =>
        AutoMovieGeometryPlanarGeometry.placeInRing({ x: x!, y: z! }, ring),
      );
      return outer! >= 0 && !inner.some((one) => one > 0);
    });
    if (!under) left ??= at;
    spots.push({ at, height: (under ?? fields[0])!.read(x!, z!) });
  };
  for (let piece: number = 0; piece < place.times.length - 1; ++piece) {
    const [at, next]: readonly [number, number] = [
      place.times[piece]!,
      place.times[piece + 1]!,
    ];
    const length: number = metres[piece + 1]! - metres[piece]!;
    const duration = next - at;
    const speed = (axis: number): number => {
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
        level, 12 * piece + 4 * axis, 0, duration, 1,
      );
      return Math.max(-least, greatest);
    };
    const travel = duration * AutoMovieGeometryMath.hypot(speed(0), speed(2));
    const needed = Math.max(1, Math.ceil((READS * length) / span), Math.ceil(travel / span));
    const parts = Number.isFinite(needed) ? Math.min(MOST_PARTS, needed) : MOST_PARTS;
    let unresolved = !(needed <= MOST_PARTS);
    for (let part = 0; part < parts; ++part) {
      const second = at + duration * (part / parts);
      if (second >= next || (spots.length && second <= spots[spots.length - 1]!.at)) {
        unresolved = true;
        continue;
      }
      pass(piece, second);
    }
    if (unresolved)
      findings.push(tellWay({
        kind: "undecided",
        value: [at, next],
        expected: "Ground readings spaced at most one body span apart",
        reason: `The ground cannot be resolved in ${MOST_PARTS} representable steps on this piece.`,
        fix: "Split the way into shorter pieces.",
      }, ["course", "onto"]));
  }
  pass(place.times.length - 2, place.times.at(-1)!);
  if (left !== null)
    findings.push(tellWay({
      kind: "missed",
      value: left,
      expected: "A way that stays on its ground",
      reason: `At ${left} of its parameter the way is outside of every ground or over a hole. It goes on over the heights that the rule of the first ground gives there.`,
      fix: "Lead the way over the ground, or state its own rise.",
    }, ["course", "onto"]));

  const above: number = own[4]! - spots[0]!.height;
  const heights: number[] = [];
  const borders: readonly number[] = spots.flatMap(({ at }, index) =>
    index === 0 || index === spots.length - 1 || corners.includes(at)
      ? [index]
      : [],
  );
  for (let run: number = 1; run < borders.length; ++run)
    heights.push(
      ...fitSpline(
        spots.slice(borders[run - 1]!, borders[run]! + 1).map((
          { at, height },
        ) => ({
          at,
          value: [height + above],
          slope: null,
          bend: null,
          hard: false,
        })),
        undefined,
        work,
      ).coefficients,
    );

  // Every knot of the level way is one of the heights, so each of its pieces is only cut.
  const { restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const size: number = 12 * (spots.length - 1);
  work?.debit("operations", size);
  const coefficients: Float64Array = allocate(size);
  let piece: number = 0;
  for (let part: number = 0; part < spots.length - 1; ++part) {
    const { at } = spots[part]!;
    while (piece < place.times.length - 2 && place.times[piece + 1]! <= at)
      ++piece;
    for (const c of [0, 2])
      restartCubicPiece(coefficients, 12 * part + 4 * c, curve.coefficients, 12 * piece + 4 * c, at - place.times[piece]!);
    coefficients.set(heights.slice(4 * part, 4 * part + 4), 12 * part + 4);
  }
  return { times: spots.map(({ at }) => at), coefficients: [...coefficients] };
}

/** Heights read over the length on which the body stands, one at each end and one between. */
const READS = 2;

/** Most parts of one piece, for a body that stands on nearly nothing. */
const MOST_PARTS = 1024;

/** One place over the ground. */
interface ISpot {
  readonly at: number;
  readonly height: number;
}
