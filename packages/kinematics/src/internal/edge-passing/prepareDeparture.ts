import {
  AutoMovieGeometryDenseLinearAlgebraOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsWaySearch } from "@automovie/physics";

import { frameOfLink } from "../frame-moving/frameOfLink";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import { holderLink } from "../frame-owners/holderLink";
import { roomFollowers } from "../joint-keeping/roomFollowers";
import type { ITimed } from "../leg-solving/ITimed";
import { ballOfSwing } from "../motion-measuring/ballOfSwing";
import { findPieces } from "../pose-joining/findPieces";
import type { ISweptLinks } from "../tree-sweep/ISweptLinks";
import { sweepFrames } from "../tree-sweep/sweepFrames";
import { writeDerivative } from "../tree-sweep/writeDerivative";
import type { IDeparting } from "./IDeparting";
import type { IWayPose } from "./IWayPose";
import { findPermittedShare } from "./findPermittedShare";

const { inverse, prepareCompose, prepareDirection } = AutoMovieGeometryRigidTransform;

/** Degrees of one radian. */
const DEGREES: number = AutoMovieGeometryMath.degrees(1);

/**
 * Bind how all links stand when some freedoms of one body leave their way by so much.
 *
 * What the body carries goes with the link that holds it, and what follows a coordinate takes its value
 * from there. Links that are held elsewhere are led back by the joints between them and the root. Where
 * these do not reach, there is no pose. Everything else is as the movement has it.
 *
 * How a point leans comes from the columns of the joints on that one pose. Whatever follows a freedom
 * goes along by the slope of its law, and the joints that lead a held link back do so by their columns.
 *
 * The freedoms are the coordinates, each in radians or metres, and then the three shifts of the root.
 *
 * @param first Number of the first link of each body among all links.
 * @param wayAt Tells how all bodies stand on their way at a second.
 */
export function prepareDeparture(
  staging: ITimed["staging"],
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, coordinates, follow, holder, root, tied }: IDeparting,
  first: Int32Array,
  wayAt: (second: number) => IWayPose | null,
): Pick<AutoMoviePhysicsWaySearch.IProps, "pose" | "lean" | "hold"> & {
  /** Corrections that kept the held links in place, in the order of follow, in degrees or metres. */
  readonly followed: (
    second: number,
    departures: Float64Array,
  ) => Float64Array | null;
} {
  const { rig } = staging.bodies[body]!;
  const { angle, distance } = staging.staging.tolerance;
  const count: number = coordinates.length + (root ? 3 : 0);
  const width: number = 6 + rig.coordinates.length;
  const followers: ReturnType<typeof roomFollowers> = roomFollowers(rig);
  const scales: readonly number[] = rig.coordinates.map(
    ({ unit }) => (unit === "deg" ? DEGREES : 1),
  );
  let bearers: { second: number; links: ReadonlyMap<number, number> } | undefined;
  // Declared above the return below, which the functions that follow it cannot run.
  let ridersByHolder: Map<number, number[]> | undefined;
  let last: ILast | null = null;

  /** First coordinate of each swing of which one may leave its way. */
  const swings: readonly number[] = [...new Set(coordinates.flatMap((
    coordinate,
  ) => {
    const { motion } = rig.coordinates[coordinate]!;
    return motion === "swing-x" ? [coordinate] : motion === "swing-y" ? [coordinate - 1] : [];
  }))];
  // A joint left at its stated value can lose room when a neighbour moves.
  const dependent = new Set([...followers.values(), ...follow]);
  for (const [i, entry] of rig.coordinates.entries())
    if (entry.by !== null || entry.motion === "twist") dependent.add(i);
  const coupledSwings = new Set(swings);
  for (const coordinate of dependent) {
    const { motion } = rig.coordinates[coordinate]!;
    if (motion === "swing-x") coupledSwings.add(coordinate);
    if (motion === "swing-y") coupledSwings.add(coordinate - 1);
  }

  return { pose, lean, hold, followed };

  function followed(
    second: number,
    departures: Float64Array,
  ): Float64Array | null {
    const { stand } = standAt(second, departures);
    if (stand === null) return null;
    const original = stand.way.pose.bodies.find((one) => one.body === body)!;
    return Float64Array.from(
      follow,
      (i) => stand.own.values[i]! - original.values[i]!,
    );
  }

  function pose(
    second: number,
    departures: Float64Array,
    out: Float64Array,
  ): boolean {
    const { stand }: ILast = standAt(second, departures);
    if (stand === null) return false;
    const { places }: IWayPose = stand.way;
    out.set(places);
    if (stand.swept === null) return true;
    out.set(stand.swept.frames, 7 * first[body]!);
    // What hangs on a link goes the way of that link.
    for (const [other, link] of bearersAt(second)) {
      const at: number = first[body]! + link;
      const shift = prepareCompose(
        prepareCompose(frameOfLink(out, at))(inverse(frameOfLink(places, at))),
      );
      for (const number of staging.bodies[other]!.rig.links.keys()) {
        const { position, rotation }: IAutoMovieRigidTransform = shift(
          frameOfLink(places, first[other]! + number),
        );
        out.set(
          [
            position.x,
            position.y,
            position.z,
            rotation.x,
            rotation.y,
            rotation.z,
            rotation.w,
          ],
          7 * (first[other]! + number),
        );
      }
    }
    return true;
  }

  function lean(
    second: number,
    departures: Float64Array,
    link: number,
    point: IAutoMovieVector3,
    out: Float64Array,
  ): void {
    out.fill(0, 0, 3 * count);
    const asked: number = bodyOfLink(first, link);
    const on: number | undefined = asked === body
      ? link - first[body]!
      : bearersAt(second).get(asked);
    if (on === undefined) return;
    const known: ILast = standAt(second, departures);
    if (known.stand === null) return;
    known.moves ??= movesOf(known.stand);
    const { swept, rates }: IMoves = known.moves;
    const column: Float64Array = writeDerivative(rig, swept, on);
    const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      point,
      frameOfLink(swept.frames, on).position,
    );
    for (const [at, own] of rates.entries()) {
      const [x, y, z, a, b, c] = shiftOf(
        column,
        own,
      ) as [number, number, number, number, number, number];
      out[3 * at] = x + b * arm.z - c * arm.y;
      out[3 * at + 1] = y + c * arm.x - a * arm.z;
      out[3 * at + 2] = z + a * arm.y - b * arm.x;
    }
  }

  /**
   * Bring departures back into what the joints admit on the pose that they lead to. What the way itself
   * has beyond a range or a border is not mended here, and goes no farther out.
   */
  function hold(second: number, departures: Float64Array): void {
    const way: Float64Array | undefined = wayAt(second)?.pose.bodies.find(
      (one) => one.body === body,
    )?.values;
    if (way === undefined) return;
    const values: Float64Array = way.slice();
    const add = (share = 1): void => {
      coordinates.forEach(
        (coordinate, at) => (values[coordinate] = way[coordinate]! + share * departures[at]! * scales[coordinate]!),
      );
      lead(values);
    };
    // A range may depend on a joint that is brought back itself, so all are read until none changes.
    for (let pass: number = 0; pass <= coordinates.length; ++pass) {
      add();
      let isChanged: boolean = false;
      coordinates.forEach((coordinate, at) => {
        const [value, own] = [values[coordinate]!, way[coordinate]!];
        const next = clamp(coordinate, value, values, way);
        if (next === value) return;
        departures[at] = (next - own) / scales[coordinate]!;
        isChanged = true;
      });
      if (isChanged) add();
      for (const first of swings) {
        const share: number = shareOfSwing(first, way, values);
        if (share === 1) continue;
        for (const [at, coordinate] of coordinates.entries())
          if (coordinate === first || coordinate === first + 1)
            departures[at]! *= share;
        isChanged = true;
      }
      if (!isChanged) break;
    }
    // An unopened follower cannot be clamped independently. Reduce the
    // departure itself, with all its couplings evaluated at each candidate.
    if (dependent.size === 0) return;
    const { roomOf, swingOf } = AutoMovieGeometryRigRoomOperations;
    let maxRatio: number = 0;
    for (let at: number = 0; at < coordinates.length; ++at) {
      const coordinate: number = coordinates[at]!;
      const tol: number = rig.coordinates[coordinate]!.unit === "deg" ? angle : distance;
      const ratio: number = Math.abs(departures[at]! * scales[coordinate]!) / tol;
      if (ratio > maxRatio) maxRatio = ratio;
    }
    const shareTolerance: number = maxRatio > 0 ? Math.min(1, REST / maxRatio) : 1;
    const beforeRanges = Array.from(dependent, (coordinate) => ({
      coordinate,
      own: way[coordinate]!,
      before: roomOf(rig, coordinate, way),
      tol: rig.coordinates[coordinate]!.unit === "deg" ? angle : distance,
    }));
    const beforeSwings = Array.from(coupledSwings, (first) => {
      const ball = ballOfSwing(rig, first);
      const beforeX = roomOf(rig, first, way);
      const beforeY = roomOf(rig, first + 1, way);
      const most: number = Math.max(
        1,
        swingOf(ball, { x: beforeX, y: beforeY }, way[first]!, way[first + 1]!).share,
      );
      return { first, ball, most };
    });
    const marginOf = (share: number): number => {
      add(share);
      let least: number = Infinity;
      for (const { coordinate, own, before, tol } of beforeRanges) {
        const value: number = values[coordinate]!;
        const { least: low, most: high } = roomOf(rig, coordinate, values);
        const upper: number = own <= before.most ? high : Math.min(own, high + (own - before.most));
        const lower: number = own >= before.least ? low : Math.max(own, low - (before.least - own));
        const margin: number = Math.min(upper - value, value - lower) / tol;
        if (margin < least) least = margin;
      }
      for (const { first, ball, most } of beforeSwings) {
        const nowX = roomOf(rig, first, values);
        const nowY = roomOf(rig, first + 1, values);
        const now: number = swingOf(ball, { x: nowX, y: nowY }, values[first]!, values[first + 1]!).share;
        const span: number = Math.max(nowX.most - nowX.least, nowY.most - nowY.least, angle);
        const margin: number = ((most - now) * span) / (2 * angle);
        if (margin < least) least = margin;
      }
      return least;
    };
    const share: number = findPermittedShare(marginOf, shareTolerance);
    if (share === 1) return;
    for (let at: number = 0; at < coordinates.length; ++at) departures[at]! *= share;
  }

  /** Keep at most the original excess on its original side. A legal
   * position has no such allowance when its range contracts. */
  function clamp(
    coordinate: number,
    value: number,
    values: Float64Array,
    way: Float64Array,
  ): number {
    const { roomOf } = AutoMovieGeometryRigRoomOperations;
    const { least, most } = roomOf(rig, coordinate, values);
    if (value >= least && value <= most) return value;
    const before = roomOf(rig, coordinate, way);
    const own = way[coordinate]!;
    if (value > most)
      return Math.min(value, own <= before.most ? most : Math.min(own, most + (own - before.most)));
    return Math.max(
      value,
      own >= before.least ? least : Math.max(own, least - (before.least - own)),
    );
  }

  /** Test the coupled and closed coordinates on the resulting pose. */
  function permitted(values: Float64Array, way: Float64Array): boolean {
    for (const coordinate of dependent) {
      const value = values[coordinate]!;
      if (clamp(coordinate, value, values, way) !== value) return false;
    }
    for (const first of coupledSwings)
      if (shareOfSwing(first, way, values) !== 1) return false;
    return true;
  }

  /** How much of the way between two swings of a ball stays within its border, or within the border that the first one has passed. */
  function shareOfSwing(
    first: number,
    from: Float64Array,
    to: Float64Array,
  ): number {
    const ball = ballOfSwing(rig, first);
    const [x, y] = [
      to[first]! - from[first]!,
      to[first + 1]! - from[first + 1]!,
    ];
    const sideOf = (values: Float64Array, share: number): number => AutoMovieGeometryRigRoomOperations.swingOf(
      ball,
      {
        x: AutoMovieGeometryRigRoomOperations.roomOf(rig, first, values),
        y: AutoMovieGeometryRigRoomOperations.roomOf(rig, first + 1, values),
      },
      from[first]! + share * x,
      from[first + 1]! + share * y,
    ).share;
    const most: number = Math.max(1, sideOf(from, 0));
    if (sideOf(to, 1) <= most) return 1;
    if (sideOf(to, 0) > most) return 0;
    return AutoMovieGeometryMath.bracketedBisection(
      (share) => sideOf(to, share) <= most,
      0,
      1,
      (REST * angle) / AutoMovieGeometryMath.hypot(x, y),
      "lower",
    );
  }

  /** The body beside its way. A search asks for the places of a pose and then how it leans. */
  function standAt(second: number, departures: Float64Array): ILast {
    if (
      last === null || last.second !== second ||
      last.departures.some((one, at) => one !== departures[at])
    )
      last =
        { second, departures: departures.slice(), stand: leave(second, departures), moves: null };
    return last;
  }

  function leave(second: number, departures: Float64Array): IStand | null {
    const way: IWayPose | null = wayAt(second);
    const own: IAutoMovieResolvedPose.IBody | undefined = way?.pose.bodies.find(
      (one) => one.body === body,
    );
    if (way === null || own === undefined) return null;
    if (departures.every((one) => one === 0)) return { way, own, swept: null };
    const values: Float64Array = own.values.slice();
    coordinates.forEach(
      (coordinate, at) => (values[coordinate]! += departures[at]! * scales[coordinate]!),
    );
    lead(values);
    const [x, y, z]: Float64Array = departures.subarray(
      coordinates.length,
    ) as unknown as Float64Array & [number, number, number];
    const position: IAutoMovieVector3 = root
      ? AutoMovieGeometryVector3.add(
          own.root.position,
          prepareDirection(axesAt(way))({ x: x!, y: y!, z: z! }),
        )
      : own.root.position;
    const moved: IAutoMovieResolvedPose.IBody = {
      ...own,
      root: { ...own.root, position },
      values,
    };
    // Few poses are asked how they lean, so their columns wait for that.
    const swept: ISweptLinks | null = tied.length === 0
      ? sweepFrames(rig, moved, null, false, false)
      : leadBack(moved, way.places, own.values);
    return swept && { way, own: moved, swept };
  }

  /** The frame in whose axes the place of the root is written. */
  function axesAt({ places }: IWayPose): IAutoMovieRigidTransform {
    const link: ReturnType<typeof holderLink> = holder === -1
      ? null
      : holderLink(staging, body, holder);
    return link === null || link.body === -1
      ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
      : frameOfLink(places, first[link.body]! + link.link);
  }

  /** Give each follower its value. One may lead the next, so they are read until none changes. */
  function lead(values: Float64Array): void {
    for (let pass: number = 0; pass < followers.size; ++pass) {
      let isChanged: boolean = false;
      for (const [coupling, follower] of followers) {
        const { value } = AutoMovieGeometryRigRoomOperations.followerOf(
          rig,
          coupling,
          follower,
          values,
        )!;
        isChanged ||= values[follower] !== value;
        values[follower] = value;
      }
      if (!isChanged) return;
    }
  }

  /** What each freedom of the search changes in the body, once the held links are led back. */
  function movesOf({ way, own, swept: known }: IStand): IMoves {
    const swept: ISweptLinks = known !== null && known.turns.length > 0
      ? known
      : sweepFrames(rig, own, null, false);
    const alone: Float64Array[] = ratesOf(coordinates, own.values);
    if (root) {
      const toWorld = prepareDirection(axesAt(way));
      for (
        const axis of
        [
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 },
        ]
      ) {
        const { x, y, z }: IAutoMovieVector3 = toWorld(axis);
        const rates: Float64Array = new Float64Array(width);
        rates.set([x, y, z]);
        alone.push(rates);
      }
    }
    if (tied.length === 0) return { swept, rates: alone };
    const ties: ITies = tiesOf(swept, own.values);
    return {
      swept,
      rates: alone.map((rates) => {
        const weights: readonly number[] | null = ties.lead(ties.shift(rates).map((
          one,
        ) => -one));
        // Where the held links cannot be led back the freedom moves nothing.
        return rates.map((rate, freedom) => (weights === null ? 0 : weights.reduce(
          (sum, weight, at) => sum + weight * ties.rates[at]![freedom]!, rate)));
      }),
    };
  }

  /** The change of all freedoms of the rig with some coordinates, each by one radian or metre with all that follows it. */
  function ratesOf(
    leaders: readonly number[],
    values: Float64Array,
  ): Float64Array[] {
    const laws = Array.from(followers, ([coupling, follower]) => ({
      follower,
      slopes: AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values)!.slopes,
    }));
    return leaders.map((leader) => {
      const rates: Float64Array = new Float64Array(width);
      rates[6 + leader] = scales[leader]!;
      for (let pass: number = 0; pass < laws.length; ++pass) {
        let isChanged: boolean = false;
        for (const { follower, slopes } of laws) {
          const rate: number = slopes.reduce(
            (sum, one) => sum + ((one.falling + one.growing) / 2) * rates[6 + one.leader]!,
            0,
          );
          isChanged ||= rates[6 + follower] !== rate;
          rates[6 + follower] = rate;
        }
        if (!isChanged) break;
      }
      return rates;
    });
  }

  /** What the joints between the held links and the root do to these links on a pose. */
  function tiesOf(swept: ISweptLinks, values: Float64Array): ITies {
    const columns: readonly Float64Array[] = tied.map((link) =>
      writeDerivative(rig, swept, link),
    );
    const shift = (rates: Float64Array): readonly number[] => columns.flatMap(
      (column) => shiftOf(column, rates),
    );
    const rates: readonly Float64Array[] = ratesOf(follow, values);
    const shifts: readonly (readonly number[])[] = rates.map(shift);
    const rows: readonly number[] = Array.from(
      { length: 6 * tied.length },
      (_, row) => row,
    );
    const gram: readonly (readonly number[])[] = rows.map((row) =>
      rows.map((other) =>
        shifts.reduce((sum, one) => sum + one[row]! * one[other]!, 0),
      ),
    );
    let posDiag: number = 0;
    let angDiag: number = 0;
    for (const row of rows) {
      const diag: number = gram[row]![row]!;
      if (row % 6 < 3) {
        if (diag > posDiag) posDiag = diag;
      } else if (diag > angDiag) {
        angDiag = diag;
      }
    }
    const angleRad: number = angle / DEGREES;
    const damping: readonly number[] = rows.map((row) => {
      const isLinear: boolean = row % 6 < 3;
      const tol: number = REST * (isLinear ? distance : angleRad);
      const scale: number = isLinear ? posDiag : angDiag;
      return Math.max(tol * tol, scale * DAMPING_SHARE);
    });
    const solve = AutoMovieGeometryDenseLinearAlgebraOperations.prepareDenseCholesky(
      gram,
      damping,
    );
    return {
      rates,
      shift,
      lead: (missing) => {
        if (solve === null) return null;
        const weights: readonly number[] = solve(missing);
        return shifts.map((one) =>
          one.reduce((sum, value, row) => sum + value * weights[row]!, 0),
        );
      },
    };
  }

  /** Lead the held links to where the movement has them, by damped least squares over their joints. */
  function leadBack(
    moved: IAutoMovieResolvedPose.IBody,
    places: Float64Array,
    way: Float64Array,
  ): ISweptLinks | null {
    const { values } = moved;
    for (let step: number = 0;; ++step) {
      const swept: ISweptLinks = sweepFrames(rig, moved, null, false);
      const missing: readonly number[] = tied.flatMap((link) =>
        between(
          frameOfLink(swept.frames, link),
          frameOfLink(places, first[body]! + link),
        ),
      );
      const isBack = (share: number): boolean => missing.every(
        (one, row) => Math.abs(one) <= share * (row % 6 < 3 ? distance : angle / DEGREES),
      );
      if (isBack(REST) || step === STEPS)
        return isBack(1) && permitted(values, way) ? swept : null;
      const changes: readonly number[] | null = tiesOf(swept, values).lead(
        missing,
      );
      if (changes === null) return null;
      follow.forEach((coordinate, at) => {
        const value: number = values[coordinate]!;
        const next: number = value + scales[coordinate]! * changes[at]!;
        values[coordinate] = clamp(coordinate, next, values, way);
      });
      lead(values);
    }
  }

  /** The link of the body on which each other one hangs then, itself or through others. */
  function bearersAt(second: number): ReadonlyMap<number, number> {
    if (bearers?.second === second) return bearers.links;
    if (ridersByHolder === undefined) {
      ridersByHolder = new Map();
      const seen: Map<number, Set<number>> = new Map();
      for (let i: number = 0; i < pieces.length; ++i) {
        const one: IAutoMovieResolvedPieces = pieces[i]!;
        if (one.holder === -1) continue;
        const link: ReturnType<typeof holderLink> = holderLink(staging, one.body, one.holder);
        if (link === null || link.body < 0 || link.body === one.body) continue;
        let set = seen.get(link.body);
        if (set === undefined) {
          set = new Set();
          seen.set(link.body, set);
          ridersByHolder.set(link.body, []);
        }
        if (!set.has(one.body)) {
          set.add(one.body);
          ridersByHolder.get(link.body)!.push(one.body);
        }
      }
    }
    const found: Map<number, number> = new Map();
    const queue: number[] = [body];
    for (let head: number = 0; head < queue.length; ++head) {
      const current: number = queue[head]!;
      const riders = ridersByHolder.get(current);
      if (riders === undefined) continue;
      for (let i: number = 0; i < riders.length; ++i) {
        const other: number = riders[i]!;
        if (other === body || found.has(other)) continue;
        const own: IAutoMovieResolvedPieces | null = findPieces(pieces, other, second, "right");
        if (own === null || own.holder === -1) continue;
        const link: ReturnType<typeof holderLink> = holderLink(staging, other, own.holder);
        if (link === null || link.body !== current) continue;
        const on: number | undefined = current === body ? link.link : found.get(current);
        if (on === undefined) continue;
        found.set(other, on);
        queue.push(other);
      }
    }
    bearers = { second, links: found };
    return found;
  }
}

/** Steps in which held links are led back at most. */
const STEPS: number = 12;

/** Share of the tolerance of the staging to which a held link counts as back and a swing ends at its border. */
const REST: number = 0.01;

/**
 * Dimensionless relative Tikhonov ridge share applied to the translational (m²) and angular
 * (rad²) Gram diagonals of damped least squares (Buss 2004, Ch. 6; sqrt = 1e-4 condition-number
 * cap), paired with `(REST * tolerance)²` so singular stretched-out limbs take finite steps at
 * every rig length scale.
 */
const DAMPING_SHARE: number = 1e-8;

/** The body beside its way. */
interface IStand {
  readonly way: IWayPose;
  readonly own: IAutoMovieResolvedPose.IBody;

  /** Its links, or `null` where it is on its way. */
  readonly swept: ISweptLinks | null;
}

/** What each freedom of a search changes on a pose. */
interface IMoves {
  /** The links with their columns. */
  readonly swept: ISweptLinks;

  /** For each freedom the change of the root and of each coordinate, in the units of the columns. */
  readonly rates: readonly Float64Array[];
}

/** The joints that lead held links back on one pose. */
interface ITies {
  /** For each of them the change of the root and of each coordinate. */
  readonly rates: readonly Float64Array[];

  /** How far a change moves the held links, six numbers for each in metres and radians. */
  readonly shift: (rates: Float64Array) => readonly number[];

  /** How far each of these joints goes to move the held links so far, or `null` where that has no answer. */
  readonly lead: (missing: readonly number[]) => readonly number[] | null;
}

/** The pose that was asked last. */
interface ILast {
  readonly second: number;
  readonly departures: Float64Array;
  readonly stand: IStand | null;
  moves: IMoves | null;
}

/** Shift in metres and turn in radians of a link by its columns under a change of all freedoms. */
function shiftOf(column: Float64Array, rates: Float64Array): readonly number[] {
  return Array.from({ length: 6 }, (_, row) => {
    let sum: number = 0;
    for (let freedom: number = 0; freedom < rates.length; ++freedom)
      sum += column[row * rates.length + freedom]! * rates[freedom]!;
    return row < 3 ? sum : sum / DEGREES;
  });
}

/** Shift in metres and turn in radians that lead one frame to another one. The turn is that of small angles, so it ends exactly. */
function between(
  from: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
): readonly number[] {
  const { rotation } = prepareCompose(to)(inverse(from));
  const twice: number = rotation.w < 0 ? -2 : 2;
  return [
    to.position.x - from.position.x,
    to.position.y - from.position.y,
    to.position.z - from.position.z,
    twice * rotation.x,
    twice * rotation.y,
    twice * rotation.z,
  ];
}
