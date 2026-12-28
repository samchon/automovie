import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import { layAdded } from "../frame-adding/layAdded";
import { keepSums } from "../joint-keeping/keepSums";
import { layRates } from "../joint-keeping/layRates";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { rootBodies } from "../least-work/rootBodies";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { overlayAdded } from "../leg-solving/overlayAdded";
import { valueOrBefore } from "../leg-solving/valueOrBefore";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import { sameInput } from "../span-recalling/sameInput";
import type { ICarriedBases } from "./ICarriedBases";
import { prepareCarriage } from "./prepareCarriage";

/**
 * Lay what is stated for each body and what is added to it, before any root is carried.
 *
 * A base whose root lies on a way of its body is laid over that way, so the way is found before it.
 * Where a way is stated beside a body that has a base itself, that one is laid first. So the bases
 * are laid again with better ways, as often as such bodies lead one another. What runs at a rate goes
 * over the bases, because it begins where they have led.
 *
 * A rate that cannot be laid is told and left out, and everything else is laid without it.
 */
export function layStated(timed: ITimed): Pick<IMovement, "stated" | "added"> {
  const { id } = timed.staging.staging;
  const carry = prepareCarriage(timed);
  let ways: IAutoMovieStagingResult<ICarriedBases, ICarriedBases> = carry();
  // The ways to come hang on the seconds alone, so their number is known from the first answer on.
  const { rounds } = ways.value;
  for (let round: number = 0; round < rounds; ++round) {
    const below: Pick<IMovement, "stated" | "added"> = layOver(
      timed,
      `${id}/carried/${round}`,
      ways.value.carried,
      null,
    );
    const previous = ways.value.carried;
    ways = carry(overlayAdded(below.stated, below.added, timed));
    // Further rounds have exactly the same inputs at a fixed point.
    if (round + 1 < rounds && sameInput(previous, ways.value.carried)) break;
  }
  // What an earlier answer has missed may be there in the last one.
  findingsOf(ways).forEach((finding) => timed.passes.tell(finding));
  return layOver(timed, id, ways.value.carried, (finding) =>
    timed.passes.tell(finding),
  );
}

/**
 * Lay the bases over the ways of their roots, then what runs at a rate, and find what is added.
 *
 * @param tell Is given what the bases miss, or `null` when a later answer tells it.
 */
function layOver(
  timed: ITimed,
  unit: string,
  carried: readonly IAutoMovieResolvedPieces[],
  tell: ((finding: IPasses.IFinding) => void) | null,
): Pick<IMovement, "stated" | "added"> {
  const { passes, staging, schedule, tracks, demand } = timed;
  const based = passes.layBase(
    unit,
    demand === undefined
      ? { staging, schedule, carried, tracks }
      : { staging, schedule, carried, tracks, demand },
  );
  if (tell)
    findingsOf(locateFindings(staging, staging.statements, based)).forEach(tell);
  const stated: IAutoMovieResolvedPieces[] = [];
  const needCoords: readonly (Set<number> | null | undefined)[] | null =
    demand === undefined ? null : demandedRateCoordinates(staging, carried, demand);
  const drivers = new Map<number, Set<number>>();
  for (const { body, coordinate } of timed.rates) {
    if (needCoords !== null) {
      const want = needCoords[body];
      if (want === undefined || (want !== null && !want.has(coordinate))) continue;
    }
    const group = drivers.get(body);
    if (group) group.add(coordinate);
    else drivers.set(body, new Set([coordinate]));
  }
  let named: Set<number>[] | undefined;
  for (const entry of based.value) {
    let own: IAutoMovieResolvedPieces = entry;
    const driven = drivers.get(entry.body);
    if (!driven) {
      stated.push(entry);
      continue;
    }
    for (const coordinate of driven)
      own = valueOrBefore(
        { tell: tell ?? (() => undefined) },
        ["bodies", entry.body],
        layRates(timed, own, coordinate, -Infinity, tell),
        own,
      );
    // With no target solve the base itself is the finished movement. Carry
    // the driven term before a later way reads this body as its frame.
    const { rig } = staging.bodies[entry.body]!;
    if (rig.couplings.some((law) => law.type === "sum" && law.least === law.most)) {
      if (!named) {
        named = [];
        for (const { statement, coordinates } of staging.statements) {
          if (statement.type === "relation") continue;
          for (const use of coordinates)
            for (const coordinate of use.coordinates)
              (named[use.body] ??= new Set()).add(coordinate);
        }
      }
      const led = new Map(listLedCoordinates(rig).map((law) => [law.follower, law]));
      const joints = { coordinates: [...own.coordinates], still: own.still.slice() };
      keepSums(staging, own, joints, driven, named[entry.body] ?? driven, led);
      own = { ...own, ...joints };
    }
    stated.push(own);
  }
  return { stated, added: layAdded(timed, stated, null) };
}

/**
 * Per-body demanded coordinates for stated rates: `undefined` skips the body, `null` lays all
 * coordinates (upstream root-frame owners), and a `Set` lays only the demanded coordinates and
 * their coupled connected components.
 */
function demandedRateCoordinates(
  staging: ITimed["staging"],
  carried: readonly IAutoMovieResolvedPieces[],
  demand: NonNullable<ITimed["demand"]>,
): readonly (Set<number> | null | undefined)[] {
  const count: number = staging.bodies.length;
  const needRoot: Uint8Array = new Uint8Array(count);
  const needCoords: (Set<number> | null | undefined)[] = new Array(count);
  const rootStack: number[] = [];
  for (const { unknown: { body, root, coordinates } } of demand.unknowns) {
    if (body < 0 || body >= count) continue;
    if (root && needRoot[body] === 0) {
      needRoot[body] = 1;
      rootStack.push(body);
    }
    if (coordinates.length > 0 && needCoords[body] !== null) {
      let own = needCoords[body];
      if (own === undefined) {
        own = new Set<number>();
        needCoords[body] = own;
      }
      for (let i: number = 0; i < coordinates.length; ++i) own.add(coordinates[i]!);
    }
  }
  if (rootStack.length > 0) {
    const bases: number[][] = staging.bodies.map((): number[] => []);
    for (const [number, { statement, bodies }] of staging.statements.entries())
      if (statement.type === "base") bases[bodies[0]!]!.push(number);
    const ways: IAutoMovieResolvedPieces[][] = staging.bodies.map(
      (): IAutoMovieResolvedPieces[] => [],
    );
    for (const way of carried) ways[way.body]!.push(way);
    while (rootStack.length > 0) {
      const body: number = rootStack.pop()!;
      if (bases[body]!.length === 0) continue;
      for (const dep of rootBodies(staging, bases[body]!, ways, body)) {
        if (dep < 0 || dep >= count) continue;
        needCoords[dep] = null;
        if (needRoot[dep] === 0) {
          needRoot[dep] = 1;
          rootStack.push(dep);
        }
      }
    }
  }
  for (let body: number = 0; body < count; ++body) {
    const own = needCoords[body];
    if (own === undefined || own === null || own.size === 0) continue;
    const { rig } = staging.bodies[body]!;
    if (rig.couplings.length === 0) continue;
    let grew: boolean = true;
    while (grew) {
      grew = false;
      for (const coupling of rig.couplings) {
        const members: number[] = couplingCoordinates(rig, coupling);
        if (!members.some((c) => own.has(c))) continue;
        for (const c of members) {
          if (!own.has(c)) {
            own.add(c);
            grew = true;
          }
        }
      }
    }
  }
  return needCoords;
}
