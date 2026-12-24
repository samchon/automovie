import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieStagingCourseRoute,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { ILine } from "./ILine";
import type { IRouteLeg } from "./IRouteLeg";
import type { IRouteSpot } from "./IRouteSpot";
import type { IWayShape } from "./IWayShape";
import { easeJumps } from "./easeJumps";
import { fitSpline } from "./fitSpline";
import { jumpInto } from "./jumpInto";
import { refuseWay } from "./refuseWay";
import { walkLines } from "./walkLines";

const PRODUCER = "AutoMovieKinematicsPathLaying.lay";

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
 */
export function layRoute(
  course: IAutoMovieStagingCourseRoute,
  start: AutoMovieKinematicsPathLaying.IEnd,
  tolerance: number,
): IAutoMovieStagingResult<IWayShape> {
  const legs: IRouteLeg[] = [];
  let before: number = 0;
  for (const [index, piece] of course.pieces.entries()) {
    const length: number = piece.kind === "turn" ? piece.radius * AutoMovieGeometryMath.radians(Math.abs(piece.angle)) : piece.length;
    if (length <= 0 || (piece.kind === "turn" && piece.radius <= 0))
      return refuseWay(PRODUCER, {
        kind: "range",
        value: length,
        expected: "A length above 0",
        reason: `Piece ${index} is ${length} m long.`,
        fix: "State a length, or a radius and an angle, above 0, or leave the piece out.",
      }, ["pieces", index]);
    const end: number = piece.kind === "turn" ? Math.sign(piece.angle) / piece.radius : piece.kind === "clothoid" ? piece.curvature : 0;
    const change: number = piece.kind === "clothoid" ? end - before : 0;
    const smooth: boolean = piece.kind === "clothoid" && piece.easement === "bloss";
    legs.push({
      length, slope: (piece.rise ?? 0) / length, reverse: piece.reverse ?? false,
      bend: smooth
        ? Float64Array.of(before, 0, (3 * change) / length ** 2, (-2 * change) / AutoMovieGeometryMath.pow(length, 3))
        : Float64Array.of(end - change, change / length, 0, 0),
    });
    before = end;
  }

  const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    start.at.rotation,
    course.attitude.type === "along" ? course.attitude.axis : { x: 0, y: 0, z: 1 },
  );
  const travel: IAutoMovieVector3 = start.along ?? (legs[0]!.reverse ? { x: -forward.x, y: 0, z: -forward.z } : forward);
  const level: number = Math.sqrt(travel.x * travel.x + travel.z * travel.z);
  if (level <= 1e-6)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: null,
      expected: "A direction over the ground at the begin",
      reason: "The frame points straight up or down at the begin, so the pieces have no direction over the ground.",
      fix: "State a course through points for a way that rises straight.",
    }, ["start"]);

  const whole: number = legs.reduce((sum, leg) => sum + leg.length, 0);
  const parts: { readonly from: number; readonly to: number; readonly backward: boolean }[] = [];
  const [times, coefficients, corners, passes]: [number[], number[], number[], number[]] = [[0], [], [], []];
  const { x, y, z } = start.at.position;
  let spot: IRouteSpot = { ground: 0, x, y, z, angle: AutoMovieGeometryMath.atan2(travel.x, travel.z), slope: 0 };
  let stated: IRouteSpot = spot;
  let farthest: number = 0;
  for (let first: number = 0; first < legs.length; ) {
    let last: number = first;
    while (last + 1 < legs.length && legs[last + 1]!.reverse === legs[first]!.reverse && course.pieces[last]!.pause === undefined) ++last;
    const run: readonly IRouteLeg[] = legs.slice(first, last + 1);
    const moving: boolean = first === 0 && start.along !== null;
    // The bend that is there at the begin, to the left of the way.
    const bend: number | null = moving && start.bend
      ? (start.bend.x * travel.z - start.bend.z * travel.x) / level
      : null;
    const slope: number | null = moving ? travel.y / level : null;
    let behind: number = 0;
    const borders: readonly (readonly [from: number, to: number])[] = run.map((leg) => {
      const from: number = behind;
      behind += leg.length;
      return [from, behind];
    });
    const ease = (read: (leg: IRouteLeg) => Float64Array, from: number | null, reach: (jump: number, atBegin: boolean) => number): readonly ILine[] => {
      const lines: readonly ILine[] = run.map((leg, index) => ({ from: borders[index]![0], to: borders[index]![1], coefficients: read(leg) }));
      const count: number = lines.filter((line, index) => jumpInto(line, lines[index - 1], from) !== 0).length;
      return easeJumps(lines, from, (jump, atBegin) => reach(Math.abs(jump) * count, atBegin));
    };
    const round: number = course.round || tolerance / 2;
    const bends: readonly ILine[] = ease((leg) => leg.bend, bend, (jump, atBegin) => Math.sqrt(((atBegin ? 12 : 24) * round) / jump));
    const slopes: readonly ILine[] = ease((leg) => Float64Array.of(leg.slope, 0, 0, 0), slope, (jump, atBegin) => ((atBegin ? 6 : 8) * round) / jump);
    const spots: readonly IRouteSpot[] = walkLines({ ...spot, slope: slopes[0]!.coefficients[0]! }, bends, slopes, tolerance / 2);

    const direction = (one: IRouteSpot): readonly number[] =>
      [AutoMovieGeometryMath.sin(one.angle), one.slope, AutoMovieGeometryMath.cos(one.angle)].map((value) => value * whole);
    const end: number = spots.length - 1;
    const share = (one: IRouteSpot): number => (one.ground >= whole * (1 - 1e-15) ? 1 : one.ground / whole);
    const part = fitSpline(spots.map((one, index) => ({
      at: share(one), value: [one.x, one.y, one.z], hard: false,
      slope: index === 0 || index === end ? direction(one) : null,
      bend: index === 0 && bend !== null
        ? [bend * AutoMovieGeometryMath.cos(one.angle), slopes[0]!.coefficients[1]!, -bend * AutoMovieGeometryMath.sin(one.angle)].map((value) => value * whole * whole)
        : null,
    })));
    times.push(...part.times.slice(1));
    coefficients.push(...part.coefficients);
    let ground: number = spot.ground;
    for (const leg of run) {
      ground += leg.length;
      const line = { from: 0, to: leg.length };
      const [ideal, laid] = [
        walkLines(stated, [{ ...line, coefficients: leg.bend }], [{ ...line, coefficients: Float64Array.of(leg.slope, 0, 0, 0) }], Infinity).at(-1)!,
        spots.reduce((near, one) => (Math.abs(one.ground - ground) < Math.abs(near.ground - ground) ? one : near)),
      ];
      farthest = Math.max(farthest, Math.sqrt((ideal.x - laid.x) ** 2 + (ideal.y - laid.y) ** 2 + (ideal.z - laid.z) ** 2));
      stated = ideal;
      passes.push(share(laid));
    }
    parts.push({ from: share(spot), to: share(spots[end]!), backward: run[0]!.reverse });
    spot = spots[end]!;
    first = last + 1;
    if (first === legs.length) break;
    corners.push(share(spot));
    if (legs[first]!.reverse !== run[0]!.reverse) {
      spot = { ...spot, angle: spot.angle + Math.PI };
      stated = { ...stated, angle: stated.angle + Math.PI };
    }
  }
  return {
    success: true,
    value: {
      place: { times, coefficients }, passes, corners, farthest,
      backward: (at) => parts.find((part) => at <= part.to)?.backward ?? parts.at(-1)!.backward,
    },
  };
}
