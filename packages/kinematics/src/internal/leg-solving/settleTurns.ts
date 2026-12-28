import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { placeStarts } from "../frame-moving/placeStarts";
import { placesOfSite } from "../frame-moving/placesOfSite";
import { readPose } from "../frame-moving/readPose";
import { turnSite } from "../frame-moving/turnSite";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { followDelays } from "../frame-owners/followDelays";
import { findPieces } from "../pose-joining/findPieces";
import { waysAt } from "../way-playing/waysAt";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";

/**
 * Give both frames of some relations the nearest of the places at which their sites fit alike.
 *
 * It is read once, just before a relation begins in the movement as far as it is known, and holds for
 * the whole relation. A body that begins with it, and that it carries, is read where it starts. The
 * place counts that leaves the least to turn, and of those the one that leaves the least to go. What is
 * alike within the tolerances takes the lower number. A turn that the relation leaves open asks for
 * nothing, so such a site stays as it is drawn. So does one whose frames have no place yet.
 *
 * A relation that goes on from another one between the same frames takes the place of that one.
 *
 * @param pieces The movement as far as it is known.
 * @param relations Numbers of the relations that begin.
 */
export function settleTurns(
  timed: ITimed,
  pieces: IMovement["pieces"],
  relations: readonly number[],
): IAutoMovieStagingResult<ITimed> {
  const { staging, schedule } = timed;
  const { statements } = staging;
  const begins = (number: number): number => schedule.seconds[statements[number]!.from]!;
  const settled: Map<number, Turned> = new Map();
  for (
    const number of
    [...relations].sort(
      (one, other) => begins(one) - begins(other) || one - other,
    )
  ) {
    const resolved: IAutoMovieResolvedStatement = statements[number]!;
    if (
      placesOfSite(staging, resolved.frames[0]!) === 1 &&
      placesOfSite(staging, resolved.frames[1]!) === 1
    )
      continue;
    const before: Turned | undefined = [...settled].find(([one]) => {
      const { from, to } = statements[one]!;
      return schedule.seconds[to] === begins(number) && schedule.seconds[from]! < begins(number)
        && [0, 1].every((side) => isSame(statements[one]!.frames[side]!, resolved.frames[side]!));
    })?.[1];
    if (before !== undefined) {
      settled.set(number, before);
      continue;
    }
    const nearest: IAutoMovieStagingResult<Turned> = findNearest(
      timed,
      pieces,
      number,
      begins(number),
    );
    if (!nearest.success) return nearest;
    settled.set(number, nearest.value);
  }
  if ([...settled.values()].every(([a, b]) => a === 0 && b === 0))
    return { success: true, value: timed };
  return {
    success: true,
    value: {
      ...timed,
      staging: {
        ...staging,
        statements: statements.map((one, number) =>
          turnFrames(staging, one, settled.get(number) ?? [0, 0]),
        ),
      },
    },
  };
}

/** Which of the places that fit alike both frames of a relation take. */
type Turned = readonly [a: number, b: number];

/** How far a pose is from what a relation asks with one choice of these places. */
interface IMiss {
  readonly turned: Turned;

  /** Degrees over all turns that it holds. */
  readonly angle: number;

  /** Metres over all shifts that it holds. */
  readonly distance: number;
}

function findNearest(
  timed: ITimed,
  pieces: IMovement["pieces"],
  number: number,
  second: number,
): IAutoMovieStagingResult<Turned> {
  const { passes, schedule } = timed;
  const { staging, tracks } = followDelays(
    timed,
    pieces,
    [number],
    [second],
    "left",
  );
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const bodies: readonly number[] = resolved.frames.flatMap(bodiesOfFrame);
  // From its first second on the relation itself says where such a body is, so its pieces tell nothing.
  const starting: ReadonlySet<number> = new Set(
    bodies.filter(
      (body) => schedule.seconds[staging.bodies[body]!.from] === second && findPieces(pieces, body, second, "right")?.holder === number,
    ),
  );
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = starting.size === 0
    ? { success: true, value: { bodies: [] } }
    : placeStarts({ passes, staging });
  if (!starts.success) return starts;
  const read: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: bodies.filter((body) => !starting.has(body)),
    second,
    side: "left",
  });
  if (!read.success) return read;
  const pose: IAutoMovieResolvedPose = {
    bodies: [
      ...read.value.bodies,
      ...starts.value.bodies.filter(({ body }) => starting.has(body)),
    ],
  };
  const surfaced: ITimed["staging"] = passes.prepareSurfaces(staging);
  const { statement } = resolved;
  const { angle, distance } = {
    ...staging.staging.tolerance,
    ...(statement.type === "relation" ? statement.tolerance : {}),
  };
  // Measurements are synchronous. Only this relation changes between choices.
  const statements = staging.statements.slice();
  const ways = waysAt(timed.ways, second, "right");
  const missOfPlace = (turned: Turned): IMiss => {
    statements[number] = turnFrames(staging, resolved, turned);
    // What it cannot read is told by whoever solves the relation.
    const { rows } = AutoMovieKinematicsStatementMeasuring.measure({
      staging: { ...surfaced, statements },
      statement: number,
      pose,
      second,
      side: "right",
      seconds: schedule.seconds,
      kept: [],
      ways,
      moved: [],
      solids: null,
      tracks,
      bases: null,
      unknowns: [],
    }).value;
    const missOf = (unit: "deg" | "m"): number =>
      Math.sqrt(
        rows.reduce((sum, { value, unit: own, least, most }) => {
          if (own !== unit) return sum;
          const miss = Math.max(0, least - value, value - most);
          return sum + miss * miss;
        }, 0),
      );
    return { turned, angle: missOf("deg"), distance: missOf("m") };
  };
  const drawn: IMiss = missOfPlace([0, 0]);
  // No miss is below 0, so the lowest place wins at once when it lies within both tolerances.
  if (drawn.angle <= angle && drawn.distance <= distance)
    return { success: true, value: drawn.turned };
  const a = placesOfSite(staging, resolved.frames[0]!);
  const b = placesOfSite(staging, resolved.frames[1]!);
  let leastAngle = drawn.angle;
  const misses: IMiss[] = [drawn];
  for (let first = 0; first < a; ++first)
    for (let other = first === 0 ? 1 : 0; other < b; ++other) {
      const miss = missOfPlace([first, other]);
      if (miss.angle > leastAngle + angle) continue;
      // For matching sets of turns, the first row already tries every
      // relative turn about a common axis. Certify its first fit against
      // all earlier choices even when a later pair has zero residual.
      if (first === 0 && a === b && miss.angle <= angle && miss.distance <= distance &&
        misses.every((one) => one.angle > miss.angle + angle || one.distance > miss.distance + distance))
        return { success: true, value: miss.turned };
      leastAngle = Math.min(leastAngle, miss.angle);
      misses.push(miss);
    }
  let leastDistance = Infinity;
  for (const miss of misses)
    if (miss.angle <= leastAngle + angle)
      leastDistance = Math.min(leastDistance, miss.distance);
  return {
    success: true,
    value: misses.find((one) => one.angle <= leastAngle + angle && one.distance <= leastDistance + distance)!.turned,
  };
}

function turnFrames(
  staging: IAutoMovieResolvedStaging,
  resolved: IAutoMovieResolvedStatement,
  turned: Turned,
): IAutoMovieResolvedStatement {
  if (turned[0] === 0 && turned[1] === 0) return resolved;
  return {
    ...resolved,
    frames: resolved.frames.map((frame, side) => (side < 2
      ? turnSite(staging, frame, turned[side]!)
      : frame)),
  };
}

/** Whether two frames are rigid in one site at one place. */
function isSame(
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
): boolean {
  if (
    a.type === "derived" ||
    b.type === "derived" ||
    a.type !== b.type ||
    a.body !== b.body ||
    a.site !== b.site
  )
    return false;
  if (a.type === "fixed" && b.type === "fixed" && a.link !== b.link)
    return false;
  const numbers = (
    { transform: { position, rotation } }: typeof a | typeof b,
  ): readonly number[] =>
    [
      position.x,
      position.y,
      position.z,
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    ];
  const others: readonly number[] = numbers(b);
  return numbers(a).every((value, index) => value === others[index]);
}
