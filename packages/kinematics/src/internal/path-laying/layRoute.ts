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
 */
export function layRoute(
  course: IAutoMovieStagingCourseRoute,
  start: AutoMovieKinematicsPathLaying.IEnd,
  tolerance: number,
): IAutoMovieStagingResult<IWayShape> {
  const legs: IRouteLeg[] = [];
  let before: number = 0;
  for (const [index, piece] of course.pieces.entries()) {
    const refuse = (kind: "unsupported" | "range", value: number | string, expected: string, reason: string, fix: string): IAutoMovieStagingResult<never> =>
      refuseWay(PRODUCER, { kind, value, expected, reason, fix }, ["pieces", index]);
    if (piece.kind === "clothoid" && piece.easement === "bloss")
      return refuse("unsupported", "bloss", "An even change of the bend", "A bend along a cubic is not laid yet.", "State the piece with the easement clothoid.");
    const length: number = piece.kind === "turn" ? piece.radius * AutoMovieGeometryMath.radians(Math.abs(piece.angle)) : piece.length;
    if (length <= 0 || (piece.kind === "turn" && piece.radius <= 0))
      return refuse("range", length, "A length above 0", `Piece ${index} is ${length} m long.`, "State a length, or a radius and an angle, above 0, or leave the piece out.");
    const end: number = piece.kind === "turn" ? Math.sign(piece.angle) / piece.radius : piece.kind === "clothoid" ? piece.curvature : 0;
    legs.push({
      length, bend: { begin: piece.kind === "clothoid" ? before : end, end },
      slope: (piece.rise ?? 0) / length, reverse: piece.reverse ?? false,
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
    const ease = (lines: readonly { readonly length: number; readonly begin: number; readonly end: number }[], from: number | null, reach: (jump: number, atBegin: boolean) => number): readonly ILine[] => {
      const count: number = lines.filter((line, index) => line.begin !== (lines[index - 1]?.end ?? from ?? line.begin)).length;
      return easeJumps(lines, from, (jump, atBegin) => reach(Math.abs(jump) * count, atBegin));
    };
    const round: number = course.round || tolerance / 2;
    const bends: readonly ILine[] = ease(run.map((leg) => ({ length: leg.length, ...leg.bend })), bend, (jump, atBegin) => Math.sqrt(((atBegin ? 12 : 24) * round) / jump));
    const slopes: readonly ILine[] = ease(run.map((leg) => ({ length: leg.length, begin: leg.slope, end: leg.slope })), slope, (jump, atBegin) => ((atBegin ? 6 : 8) * round) / jump);
    const spots: readonly IRouteSpot[] = walkLines({ ...spot, slope: slopes[0]!.begin }, bends, slopes, tolerance / 2);

    const direction = (one: IRouteSpot): readonly number[] =>
      [AutoMovieGeometryMath.sin(one.angle), one.slope, AutoMovieGeometryMath.cos(one.angle)].map((value) => value * whole);
    const end: number = spots.length - 1;
    const share = (one: IRouteSpot): number => (one.ground >= whole * (1 - 1e-15) ? 1 : one.ground / whole);
    const part = fitSpline(spots.map((one, index) => ({
      at: share(one), value: [one.x, one.y, one.z], hard: false,
      slope: index === 0 || index === end ? direction(one) : null,
      bend: index === 0 && bend !== null
        ? [bend * AutoMovieGeometryMath.cos(one.angle), (slopes[0]!.end - slopes[0]!.begin) / (slopes[0]!.to - slopes[0]!.from), -bend * AutoMovieGeometryMath.sin(one.angle)].map((value) => value * whole * whole)
        : null,
    })));
    times.push(...part.times.slice(1));
    coefficients.push(...part.coefficients);
    let ground: number = spot.ground;
    for (const leg of run) {
      ground += leg.length;
      const line = { from: 0, to: leg.length };
      const [ideal, laid] = [
        walkLines(stated, [{ ...line, ...leg.bend }], [{ ...line, begin: leg.slope, end: leg.slope }], Infinity).at(-1)!,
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
