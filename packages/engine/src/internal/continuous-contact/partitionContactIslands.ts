import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import type { IContactIsland } from "./IContactIsland";
import type { IContactStriking } from "./IContactStriking";
import { sweepContactBoundsPairs } from "./sweepContactBoundsPairs";

const EMPTY_STOPS: IAutoMovieResolveContactEvents.IStops = [];

interface IIslandBucket {
  readonly bodies: IAutoMovieResolveContactEvents.IBody[];
  readonly weapons: IContactStriking[];
  readonly candidates: number[][];
}

/**
 * Partition live weapons and bodies over `[start, end]` into independent
 * connected contact islands so distant fights never compose, scan, or restart
 * one another (Box2D contact islands `b2CreateIsland` / `b2LinkContact` /
 * `b2MergeAwakeIslands`, `src/island.c`, box2d 4f5245d, MIT; Mirtich 2000,
 * "Timewarp Rigid Body Simulation").
 *
 * Two participants belong to the same island when:
 * - a live weapon's swept bounds over `[start, end]` overlap a non-owner
 *   body's swept bounds (or either is unbounded),
 * - a weapon belongs to its owner body (coupling stops and mutual `carried`
 *   stops), or
 * - two weapons share a rigid-part `group` (coupling group halts).
 *
 * Components with zero overlapping weapon–body pairs cannot collide and are
 * omitted. When no weapon or no body supplies bounds, one island holds
 * all live weapons and all bodies without pair culling.
 *
 * @param weapons All admitted weapons, sorted by ascending live start.
 * @param bodies Input bodies in declaration order.
 * @param bodyPlaces Map from body id to index in `bodies`.
 * @param start Span start, seconds.
 * @param end Span end, seconds.
 * @returns Active independent contact islands.
 */
export function partitionContactIslands(
  weapons: readonly IContactStriking[],
  bodies: readonly IAutoMovieResolveContactEvents.IBody[],
  bodyPlaces: ReadonlyMap<string, number>,
  start: number,
  end: number,
): IContactIsland[] {
  const live: IContactStriking[] = [];
  for (const striking of weapons) {
    if (striking.start > end) break;
    if ((striking.weapon.end ?? Infinity) >= start) live.push(striking);
  }
  if (live.length === 0 || bodies.length === 0) return [];

  let anyWeaponBounds: boolean = false;
  for (const striking of live)
    if (striking.weapon.bounds !== undefined) {
      anyWeaponBounds = true;
      break;
    }
  let anyBodyBounds: boolean = false;
  if (anyWeaponBounds)
    for (const body of bodies)
      if (body.bounds !== undefined) {
        anyBodyBounds = true;
        break;
      }
  if (!anyWeaponBounds || !anyBodyBounds)
    return [{ weapons: live, bodies, candidates: undefined }];

  const liveWeapons: readonly IAutoMovieResolveContactEvents.IWeapon[] =
    live.map((s: IContactStriking): IAutoMovieResolveContactEvents.IWeapon => s.weapon);
  const weaponBoxes: readonly (IAutoMovieResolveContactEvents.IBounds | undefined)[] =
    live.map(
      (s: IContactStriking): IAutoMovieResolveContactEvents.IBounds | undefined =>
        s.weapon.bounds?.(
          Math.max(start, s.start),
          Math.min(end, s.weapon.end ?? Infinity),
          EMPTY_STOPS,
        ),
    );
  const bodyBoxes: readonly (IAutoMovieResolveContactEvents.IBounds | undefined)[] =
    bodies.map(
      (body: IAutoMovieResolveContactEvents.IBody): IAutoMovieResolveContactEvents.IBounds | undefined =>
        body.bounds?.(start, end, EMPTY_STOPS),
    );
  const candidates: number[][] | undefined = sweepContactBoundsPairs(
    liveWeapons,
    weaponBoxes,
    bodies,
    bodyBoxes,
  );
  if (candidates === undefined)
    return [{ weapons: live, bodies, candidates: undefined }];

  const bodyCount: number = bodies.length;
  const weaponCount: number = live.length;
  const total: number = bodyCount + weaponCount;
  const parent: Int32Array = Int32Array.from(
    { length: total },
    (_: unknown, i: number): number => i,
  );
  const rank: Uint8Array = new Uint8Array(total);
  function find(x: number): number {
    let curr: number = x;
    while (parent[curr] !== curr) {
      const next: number = parent[curr]!;
      parent[curr] = parent[next]!;
      curr = next;
    }
    return curr;
  }
  function union(a: number, b: number): void {
    const ra: number = find(a);
    const rb: number = find(b);
    if (ra === rb) return;
    const rankA: number = rank[ra]!;
    const rankB: number = rank[rb]!;
    if (rankA < rankB) parent[ra] = rb;
    else if (rankA > rankB) parent[rb] = ra;
    else {
      parent[rb] = ra;
      rank[ra] = rankA + 1;
    }
  }

  const unowned: Map<string, number> = new Map();
  const firstByGroup: Map<number, number> = new Map();
  for (let wi: number = 0; wi < weaponCount; ++wi) {
    const node: number = bodyCount + wi;
    for (const bi of candidates[wi]!) union(node, bi);
    const striking: IContactStriking = live[wi]!;
    const owner: string = striking.weapon.owner;
    const ownerPlace: number | undefined = bodyPlaces.get(owner);
    if (ownerPlace !== undefined) union(node, ownerPlace);
    else {
      const first: number | undefined = unowned.get(owner);
      if (first !== undefined) union(node, first);
      else unowned.set(owner, node);
    }
    if (striking.group >= 0) {
      const firstGroup: number | undefined = firstByGroup.get(striking.group);
      if (firstGroup !== undefined) union(node, firstGroup);
      else firstByGroup.set(striking.group, node);
    }
  }
  // A non-live weapon that shares a rigid-part group with a live weapon could
  // still be stopped via `carried`, halting that group; couple its owner body.
  if (firstByGroup.size > 0 && live.length < weapons.length)
    for (const striking of weapons) {
      if (striking.group < 0) continue;
      const rep: number | undefined = firstByGroup.get(striking.group);
      if (rep === undefined) continue;
      const ownerPlace: number | undefined = bodyPlaces.get(striking.weapon.owner);
      if (ownerPlace !== undefined) union(rep, ownerPlace);
    }

  const buckets: Map<number, IIslandBucket> = new Map();
  for (let wi: number = 0; wi < weaponCount; ++wi) {
    if (candidates[wi]!.length === 0) continue;
    const root: number = find(bodyCount + wi);
    if (!buckets.has(root))
      buckets.set(root, { bodies: [], weapons: [], candidates: [] });
  }
  if (buckets.size === 0) return [];

  const localBodyIndex: Int32Array = new Int32Array(bodyCount);
  for (let bi: number = 0; bi < bodyCount; ++bi) {
    const bucket: IIslandBucket | undefined = buckets.get(find(bi));
    if (bucket === undefined) continue;
    localBodyIndex[bi] = bucket.bodies.length;
    bucket.bodies.push(bodies[bi]!);
  }
  for (let wi: number = 0; wi < weaponCount; ++wi) {
    const bucket: IIslandBucket | undefined = buckets.get(find(bodyCount + wi));
    if (bucket === undefined) continue;
    bucket.weapons.push(live[wi]!);
    bucket.candidates.push(
      candidates[wi]!.map((bi: number): number => localBodyIndex[bi]!),
    );
  }
  return [...buckets.values()];
}
