import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieMaterializeCompiledPopulation,
  IAutoMoviePopulationDesign,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import type { TellPopulation } from "./TellPopulation";

/**
 * Bind a crowd population to the named seats, lanes, and ground of a compiled place (#8817).
 *
 * - Addresses every member by stable `(region, key)` drawn solely from `(seed, region, key)`
 *   so removing a row leaves every surviving member's transform and draw bit-for-bit equal.
 * - Excludes obstacles, clear areas, and timed boundary gaps; when fewer fit, places those
 *   and reports the placed count via `tell`.
 * - Supports timed hero reservations (`from`..`to`) leaving reserved slots empty during their
 *   interval without moving any other member.
 */
export function seatPlacePopulation(props: {
  readonly population: IAutoMoviePopulationDesign;
  readonly place: IAutoMovieMaterializeCompiledPopulation.IPlaceContext;
  readonly prototypes: readonly IAutoMovieCompiledInstancePrototype[];
  readonly second?: number;
  readonly boundaryGap?: {
    readonly atSecond: number;
    readonly center: IAutoMovieVector3;
    readonly radius: number;
  };
  readonly tell?: TellPopulation;
}): seatPlacePopulation.IResult {
  const { population, place, prototypes, tell } = props;
  const binding = population.place;
  const regionKey: string = binding?.region?.join("/") ?? binding?.environment ?? population.id;
  const clearSet = new Set<string>(
    (binding?.clearAreas ?? []).map((p) => p.join("/")),
  );
  const obstacles = place.obstacles ?? [];
  const second: number = props.second ?? binding?.gapInstant ?? 0;
  const gapActive: boolean =
    props.boundaryGap !== undefined && second >= props.boundaryGap.atSecond;

  const sitePaths: readonly string[] = binding?.sites
    ? binding.sites.map((s) => s.join("/"))
    : place.sites
      ? [...place.sites.keys()]
      : [];

  interface ICandidate {
    readonly key: string;
    readonly address: string;
    readonly frame: IAutoMovieRigidTransform;
    readonly rank: number;
    readonly prototype: string;
    readonly scale: number;
  }

  const totalWeight: number = prototypes.reduce((s, p) => s + (p.weight > 0 ? p.weight : 0), 0);
  const available: ICandidate[] = [];

  for (const key of sitePaths) {
    if (clearSet.has(key)) continue;
    const rawFrame = place.sites?.get(key);
    if (!rawFrame) continue;
    let pos: IAutoMovieVector3 = rawFrame.position;
    if (binding?.ground && place.groundAt) {
      const sample = place.groundAt(pos.x, pos.z);
      if (sample !== null) pos = { x: pos.x, y: sample.y, z: pos.z };
    }
    const blockedByObstacle: boolean = obstacles.some(
      (obs) => hypotBinary64(pos.x - obs.x, pos.z - obs.z) <= obs.radius,
    );
    if (blockedByObstacle) continue;
    if (gapActive && props.boundaryGap) {
      const dGap: number = hypotBinary64(
        pos.x - props.boundaryGap.center.x,
        pos.z - props.boundaryGap.center.z,
      );
      if (dGap <= props.boundaryGap.radius) continue;
    }

    // Deterministic per-key draw: independent of every sibling or removed row (#8817 / #8820)!
    const memberRng = createRandom(deriveSeed(String(population.seed), regionKey, key));
    const rank: number = memberRng.stream("select").float(0);
    const protoTicket: number = memberRng.stream("prototype").float(0) * totalWeight;
    let chosenProto: string = prototypes[0]?.id ?? "default";
    let acc: number = 0;
    for (const p of prototypes) {
      acc += p.weight > 0 ? p.weight : 0;
      if (protoTicket < acc) {
        chosenProto = p.id;
        break;
      }
    }
    const scaleRange = population.variation?.scale;
    const scale: number =
      scaleRange !== undefined && scaleRange.max > scaleRange.min
        ? scaleRange.min + memberRng.stream("scale").float(0) * (scaleRange.max - scaleRange.min)
        : scaleRange?.min ?? 1;

    available.push({
      key,
      address: `${regionKey}/${key}`,
      frame: { position: pos, rotation: rawFrame.rotation },
      rank,
      prototype: chosenProto,
      scale,
    });
  }

  // Compute desired member count from share (e.g., 200 seats * 0.7 = 140), density, or explicit count.
  const desiredCount: number =
    binding?.share !== undefined
      ? Math.round(sitePaths.length * Math.max(0, Math.min(1, binding.share)))
      : population.count;

  // Select members purely by key-seeded threshold when `share` is given so removing a row
  // never changes which surviving seats are occupied; fall back to rank order to hit exact count.
  let selected: ICandidate[];
  if (available.length < desiredCount) {
    selected = [...available];
    tell?.({
      kind: "range",
      path: `populations.${population.id}.place`,
      message: `Placed ${available.length} of ${desiredCount} requested members after exclusions`,
      value: available.length,
    });
  } else if (binding?.share !== undefined) {
    const byRank = [...available].sort((a, b) => a.rank - b.rank || a.key.localeCompare(b.key));
    selected = byRank.slice(0, desiredCount);
    // Keep stable declaration order by key for deterministic output.
    const keepKeys = new Set(selected.map((s) => s.key));
    selected = available.filter((c) => keepKeys.has(c.key));
  } else {
    selected = available.slice(0, desiredCount);
  }

  // Apply timed hero reservations: reserved slots stay empty during [from, to] and nobody else moves!
  const heroSlots = new Map<number, IAutoMoviePopulationDesign.IHero>();
  for (const hero of population.heroes ?? []) {
    const activeFrom: boolean = hero.from === undefined || second >= hero.from;
    const activeTo: boolean = hero.to === undefined || second <= hero.to;
    if (activeFrom && activeTo) {
      heroSlots.set(hero.slot, hero);
    }
  }

  const members: seatPlacePopulation.IMember[] = [];
  const reservedHeroSlots: number[] = [];
  const countsByPrototype = new Map<string, number>();

  for (let slot: number = 0; slot < selected.length; ++slot) {
    const cand = selected[slot]!;
    if (heroSlots.has(slot)) {
      reservedHeroSlots.push(slot);
      continue;
    }
    members.push({
      slot,
      region: regionKey,
      key: cand.key,
      address: cand.address,
      frame: cand.frame,
      prototype: cand.prototype,
      scale: cand.scale,
    });
    countsByPrototype.set(
      cand.prototype,
      (countsByPrototype.get(cand.prototype) ?? 0) + 1,
    );
  }

  const countedSets: seatPlacePopulation.ICountedSet[] = prototypes.map((p) => ({
    prototypeId: p.id,
    model: p.model,
    count: countsByPrototype.get(p.id) ?? 0,
  }));

  return {
    totalSelected: selected.length,
    members,
    reservedHeroSlots,
    countedSets,
  };
}

export namespace seatPlacePopulation {
  export interface IMember {
    readonly slot: number;
    readonly region: string;
    readonly key: string;
    readonly address: string;
    readonly frame: IAutoMovieRigidTransform;
    readonly prototype: string;
    readonly scale: number;
  }

  export interface ICountedSet {
    readonly prototypeId: string;
    readonly model: string;
    readonly count: number;
  }

  export interface IResult {
    /** Total occupied + hero-reserved seat count before excluding active timed hero slots. */
    readonly totalSelected: number;
    /** Active crowd members placed at this instant (excluding active hero slots). */
    readonly members: readonly IMember[];
    /** Slots left empty for heroes at this instant without shifting any other member. */
    readonly reservedHeroSlots: readonly number[];
    /** Counted prototype sets ready for Film views. */
    readonly countedSets: readonly ICountedSet[];
  }
}
