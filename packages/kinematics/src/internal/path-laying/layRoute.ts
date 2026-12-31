import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingCourseRoute,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ILine } from "./ILine";
import type { IRouteLeg } from "./IRouteLeg";
import type { IRouteSpot } from "./IRouteSpot";
import type { IWayShape } from "./IWayShape";
import { easeJumps } from "./easeJumps";
import { fitExact } from "./fitExact";
import { jumpInto } from "./jumpInto";
import { standAt } from "./standAt";
import { tellWay } from "./tellWay";
import { walkCurve } from "./walkCurve";
import { walkLines } from "./walkLines";

/**
 * Lay straights, turns and clothoids one behind the other, with their bend and their slope
 * eased where they jump.
 *
 * A jump `Δ` of the bend that is spread over `L` metres shifts what follows by `L² Δ / 24`,
 * and one of the slope lifts it by `L Δ / 8`. `L` is as long as the round of the course
 * allows, or half of the tolerance without one. The other half is left to the knots.
 *
 * A piece whose bend changes by the easement of Bloss follows `3 t² - 2 t³` of its share `t`
 * and turns by the same angle as one with an even change.
 *
 * A piece without a length is left out. A frame that points straight up or down sets off to where
 * its forward axis would come down first.
 *
 * @param findings Gets what the way does not meet, and what was assumed for it.
 * @param work Charged each walk over the pieces, and each spline through it.
 *
 * @reference [D. S. Meek and D. J. Walton, Clothoid Spline Transition Spirals, Math. Comp. 59(199):117–133 (1992)](https://doi.org/10.1090/S0025-5718-1992-1134736-8): planar straight, circular arc, and Euler/clothoid curvature-transition route geometry (plus Bloss cubic curvature easement `3t² - 2t³`).
 */
export function layRoute(
  course: AutoMovieResolvedNumbers<IAutoMovieStagingCourseRoute>,
  start: AutoMovieKinematicsPathLaying.IEnd,
  tolerance: number,
  findings: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): IWayShape {
  const legs: IRouteLeg[] = [];
  const pieces: AutoMovieResolvedNumbers<IAutoMovieStagingCourseRoute>["pieces"][number][] = [];
  /** For each piece, the number of legs that are done when it ends. */
  const ends: number[] = [];
  let before: number = 0;
  for (const [index, piece] of course.pieces.entries()) {
    const length: number = piece.kind === "turn"
      ? piece.radius * AutoMovieGeometryMath.radians(Math.abs(piece.angle))
      : piece.length;
    if (length <= 0 || (piece.kind === "turn" && piece.radius <= 0)) {
      findings.push(tellWay({
        kind: "range",
        value: length,
        expected: "A length above 0",
        reason: `Piece ${index} is ${length} m long, so it is left out.`,
        fix: "State a length, or a radius and an angle, above 0, or leave the piece out.",
      }, ["course", "pieces", index]));
      ends.push(legs.length);
      continue;
    }
    const end: number = piece.kind === "turn"
      ? Math.sign(piece.angle) / piece.radius
      : piece.kind === "clothoid"
        ? piece.curvature
        : 0;
    const change: number = piece.kind === "clothoid" ? end - before : 0;
    const smooth: boolean = piece.kind === "clothoid" &&
      piece.easement === "bloss";
    legs.push({
      length,
      slope: (piece.rise ?? 0) / length,
      reverse: piece.reverse ?? false,
      bend: smooth
        ? Float64Array.of(
            before,
            0,
            (3 * change) / (length * length),
            (-2 * change) / AutoMovieGeometryMath.pow(length, 3),
          )
        : Float64Array.of(end - change, change / length, 0, 0),
    });
    pieces.push(piece);
    ends.push(legs.length);
    before = end;
  }
  if (legs.length === 0)
    return standAt([start.at.position.x, start.at.position.y, start.at.position.z], ends.length);

  const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    start.at.rotation,
    course.attitude.type === "along"
      ? course.attitude.axis
      : { x: 0, y: 0, z: 1 },
  );
  const stated: IAutoMovieVector3 = start.along ??
    (legs[0]!.reverse ? { x: -forward.x, y: 0, z: -forward.z } : forward);
  const steep: boolean = Math.sqrt(stated.x * stated.x + stated.z * stated.z) <=
    LEVEL;
  const travel: IAutoMovieVector3 = steep ? comeDown() : stated;
  const level: number = Math.sqrt(travel.x * travel.x + travel.z * travel.z);

  const whole: number = legs.reduce((sum, leg) => sum + leg.length, 0);
  const parts: { readonly from: number; readonly to: number; readonly backward: boolean }[] = [];
  const [times, coefficients, corners, passes]: [number[], number[], number[], number[]] = [
    [0],
    [],
    [],
    [],
  ];
  const { x, y, z } = start.at.position;
  let spot: IRouteSpot = {
    ground: 0,
    x,
    y,
    z,
    angle: AutoMovieGeometryMath.atan2(travel.x, travel.z),
    slope: 0,
  };
  let ideal: IRouteSpot = spot;
  let farthest: number = 0;
  for (let first: number = 0; first < legs.length; ) {
    let last: number = first;
    while (
      last + 1 < legs.length &&
      legs[last +
      1]!.reverse === legs[first]!.reverse &&
      !pieces[last]!.corner
    )
      ++last;
    const run: readonly IRouteLeg[] = legs.slice(first, last + 1);
    const moving: boolean = first === 0 && start.along !== null && !steep;
    // The bend that is there at the begin, to the left of the way.
    const bend: number | null = moving && start.bend
      ? (start.bend.x * travel.z - start.bend.z * travel.x) / level
      : null;
    const slope: number | null = moving ? travel.y / level : null;
    let behind: number = 0;
    const borders: readonly (readonly [from: number, to: number])[] = run.map(
      (leg) => {
        const from: number = behind;
        behind += leg.length;
        return [from, behind];
      },
    );
    const ease = (
      read: (leg: IRouteLeg) => Float64Array,
      from: number | null,
      reach: (jump: number, atBegin: boolean) => number,
    ): readonly ILine[] => {
      const lines: readonly ILine[] = run.map((leg, index) => ({
        from: borders[index]![0],
        to: borders[index]![1],
        coefficients: read(leg),
      }));
      const count: number = lines.filter(
        (line, index) => jumpInto(line, lines[index - 1], from) !== 0,
      ).length;
      return easeJumps(lines, from, (jump, atBegin) =>
        reach(Math.abs(jump) * count, atBegin),
      );
    };
    const round: number = course.round ?? tolerance / 2;
    const bends: readonly ILine[] = ease(
      (leg) => leg.bend,
      bend,
      (jump, atBegin) => Math.sqrt(((atBegin ? 12 : 24) * round) / jump),
    );
    const slopes: readonly ILine[] = ease(
      (leg) => Float64Array.of(leg.slope, 0, 0, 0),
      slope,
      (jump, atBegin) => ((atBegin ? 6 : 8) * round) / jump,
    );
    const spots: readonly IRouteSpot[] = walkLines(
      { ...spot, slope: slopes[0]!.coefficients[0]! },
      bends,
      slopes,
      tolerance / 2,
      work,
    );

    const end: number = spots.length - 1;
    const share = (one: IRouteSpot): number => last + 1 === legs.length && one === spots[end]
      ? 1
      : one.ground / whole;
    const shares: readonly number[] = spots.map(share);
    const increasing = end >= 1 &&
      shares.every((one, i) => i === 0 || one > shares[i - 1]!);
    if (!increasing) return tooLarge();
    const { part, missed } = fitExact(
      walkCurve(spots, shares, bends, slopes, whole),
      shares,
      {
        rests: [false, false],
        bend: bend === null
          ? null
          : [bend * AutoMovieGeometryMath.cos(spot.angle), slopes[0]!.coefficients[1]!, -bend * AutoMovieGeometryMath.sin(spot.angle)].map(
              (value) => value * whole * whole,
            ),
      },
      undefined,
      tolerance / 2,
      work,
    );
    if (part.unresolved)
      return { place: part, passes: ends.map(() => 0), corners: [], farthest: 0, backward: () => false };
    if (missed > tolerance / 2)
      findings.push(tellWay({
        kind: "range",
        value: tolerance,
        expected: "A tolerance that the knots of the route keep",
        reason: `The curve through this route is not proven to keep ${tolerance} m with 4096 knots or with the shortest interval between them. It can miss the route by up to ${missed} m.`,
        fix: "State a greater tolerance of distance, or split the route into shorter runs.",
      }, ["tolerance", "distance"]));
    for (let i = 1; i < part.times.length; ++i) times.push(part.times[i]!);
    for (const value of part.coefficients) coefficients.push(value);
    let cursor: number = 0;
    let ground: number = spot.ground;
    for (const leg of run) {
      ground += leg.length;
      const line = { from: 0, to: leg.length };
      const next = walkLines(
        ideal,
        [{ ...line, coefficients: leg.bend }],
        [{ ...line, coefficients: Float64Array.of(leg.slope, 0, 0, 0) }],
        Infinity,
        work,
      ).at(-1);
      if (!next) return tooLarge();
      while (cursor < end &&
        Math.abs(spots[cursor + 1]!.ground - ground) < Math.abs(spots[cursor]!.ground - ground))
        ++cursor;
      const laid = spots[cursor]!;
      farthest =
        Math.max(farthest, AutoMovieGeometryVector3.distance(next, laid));
      ideal = next;
      passes.push(share(laid));
    }
    parts.push({
      from: share(spot),
      to: share(spots[end]!),
      backward: run[0]!.reverse,
    });
    spot = spots[end]!;
    first = last + 1;
    if (first === legs.length) break;
    corners.push(share(spot));
    if (legs[first]!.reverse !== run[0]!.reverse) {
      spot = { ...spot, angle: spot.angle + Math.PI };
      ideal = { ...ideal, angle: ideal.angle + Math.PI };
    }
  }
  return {
    place: { times, coefficients },
    corners,
    farthest,
    passes: ends.map((count) => (count === 0 ? 0 : passes[count - 1]!)),
    backward: (at) => parts.find((part) => at <= part.to)?.backward ?? parts.at(-1)!.backward,
  };

  /** Keep a usable result beside the diagnostic when the route cannot be sampled. */
  function tooLarge(): IWayShape {
    findings.push(tellWay({
      kind: "range",
      value: whole,
      expected: "A route whose steps fit in one array at distinct distances",
      reason: "The route needs more steps than can be represented, so it stays at its start.",
      fix: "Split the route into shorter runs.",
    }, ["course", "pieces"]));
    return standAt([x, y, z], ends.length);
  }

  /** The direction over the ground in which a frame on a steep way sets off. */
  function comeDown(): IAutoMovieVector3 {
    const isLevel = ({ x: across, z: ahead }: IAutoMovieVector3): boolean => Math.sqrt(across * across + ahead * ahead) >
      LEVEL;
    const upright: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      start.at.rotation,
      course.attitude.type === "along"
        ? course.attitude.upright
        : { x: 0, y: 1, z: 0 },
    );
    // A frame that was raised until it points upward has its upright axis behind it.
    const down: number = -Math.sign(forward.y);
    const own: IAutoMovieVector3 = isLevel(forward)
      ? forward
      : { x: down * upright.x, y: 0, z: down * upright.z };
    const heading: IAutoMovieVector3 = isLevel(own)
      ? own
      : { x: 0, y: 0, z: 1 };
    findings.push(tellWay({
      kind: "missing", value: null, expected: "A direction over the ground at the begin",
      reason: "The way begins straight up or down, so the pieces have no direction over the ground. They set off to where the frame would point if it were laid level.",
      fix: "State a course through points for a way that rises straight.",
    }, ["during", "from"], "warning"));
    const side: number = legs[0]!.reverse ? -1 : 1;
    return { x: side * heading.x, y: 0, z: side * heading.z };
  }
}

/** Least share of a direction that lies over the ground. */
const LEVEL = 1e-6;
