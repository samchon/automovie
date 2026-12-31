import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieMaterializeCompiledPopulation,
  IAutoMoviePopulationDesign,
  IAutoMovieRandom,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import { stationPathKey } from "../environment-runtime/stationPathKey";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { prepareReadGroundHeight } from "../world-surface-height/prepareReadGroundHeight";
import type { TellPopulation } from "./TellPopulation";

/**
 * Seat a crowd population at the named sites of a compiled place, on its ground (#8817).
 * A layout along a route places the members of a lane.
 *
 * - Addresses every member by stable `(region, key)` drawn solely from `(seed, region, key)`
 *   so removing a row leaves the transform and draws of every seat that stays occupied
 *   bit-for-bit equal. The number of seats decides how many are occupied.
 * - Seats one member in a site, however often the binding names it.
 * - Excludes obstacles, clear areas with every site inside them, and timed boundary gaps; when
 *   fewer fit, places those and reports the placed count via `tell`.
 * - Stands a seat on the highest surface at or below it, or on the highest one when all lie above.
 * - Supports timed hero reservations on `[from, to)` leaving reserved slots empty during their
 *   interval without moving any other member.
 */
export function seatPlacePopulation(props: {
  readonly population: IAutoMoviePopulationDesign;
  readonly place: IAutoMovieMaterializeCompiledPopulation.IPlaceContext;
  readonly prototypes: readonly Pick<
    IAutoMovieCompiledInstancePrototype,
    "id" | "model" | "weight"
  >[];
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
  const region: string | undefined = binding?.region && stationPathKey(binding.region);
  const regionKey: string = region ?? binding?.environment ?? population.id;
  const clearAreas: readonly string[] = (binding?.clearAreas ?? []).map(stationPathKey);
  /** Whether a site is a named area or lies in it. */
  function within(key: string, area: string): boolean {
    return key === area || key.startsWith(`${area}/`);
  }
  const obstacles = place.obstacles ?? [];
  const second: number = props.second ?? binding?.gapInstant ?? 0;
  const gap =
    props.boundaryGap !== undefined && second >= props.boundaryGap.atSecond
      ? props.boundaryGap
      : undefined;

  // Stated sites need no region. Without them the region chooses among those of the place.
  const sitePaths: readonly string[] = binding?.sites
    ? [...new Set(binding.sites.map(stationPathKey))]
    : [...(place.sites?.keys() ?? [])].filter((key): boolean =>
        region === undefined || within(key, region),
      );

  // A place gives seats and no area to multiply a density by.
  if (binding?.density !== undefined)
    tell?.({
      kind: "coverage",
      path: `populations.${population.id}.place.density`,
      message: `Population "${population.id}" states a density of ${binding.density} per square metre, which seats cannot follow. ${binding.share === undefined ? "Its count" : "Its share"} decides how many are seated.`,
      value: binding.density,
    });
  // A share counts the seats, as 0.7 of 200 seats is 140. Without one the count decides.
  const share: number | undefined = binding?.share;
  const desiredCount: number =
    share !== undefined
      ? Math.round(sitePaths.length * Math.max(0, Math.min(1, share)))
      : population.count;

  interface ICandidate {
    readonly key: string;
    readonly frame: IAutoMovieRigidTransform;
  }
  const surfaceHeight = binding?.ground && place.surfaces?.length
    ? prepareReadGroundHeight(place.surfaces)
    : undefined;
  const available: ICandidate[] = [];
  const excluded: string[] = [];

  /** Frame of a site on its ground, or null where nobody may stand. */
  function open(key: string): IAutoMovieRigidTransform | null {
    if (clearAreas.some((area): boolean => within(key, area))) return null;
    const frame: IAutoMovieRigidTransform | undefined = place.sites?.get(key);
    if (frame === undefined) return null;
    const { x, y, z } = frame.position;
    if (obstacles.some((item) => hypotBinary64(x - item.x, z - item.z) <= item.radius))
      return null;
    if (gap && hypotBinary64(x - gap.center.x, z - gap.center.z) <= gap.radius) return null;
    // A seat under a balcony stays on its own floor.
    const height: number | null =
      surfaceHeight?.({ x, z, below: y }) ?? surfaceHeight?.({ x, z }) ?? null;
    return height === null
      ? frame
      : { position: { x, y: height, z }, rotation: frame.rotation };
  }

  for (const key of sitePaths) {
    // Only a share chooses among all the seats.
    if (share === undefined && available.length >= desiredCount) break;
    const frame: IAutoMovieRigidTransform | null = open(key);
    if (frame === null) excluded.push(key);
    else available.push({ key, frame });
  }
  if (available.length < desiredCount)
    tell?.({
      kind: "range",
      path: `populations.${population.id}.place`,
      message: `Population "${population.id}" seats ${available.length} of ${desiredCount} requested members, because no other site is free.`,
      value: available.length,
    });

  // Each draw follows from the key alone, whatever other sites exist (#8817 / #8820).
  const randoms: Map<string, IAutoMovieRandom> = new Map();
  function draw(key: string, stream: string): number {
    let random: IAutoMovieRandom | undefined = randoms.get(key);
    if (random === undefined) {
      random = createRandom(deriveSeed(String(population.seed), regionKey, key));
      randoms.set(key, random);
    }
    return random.stream(stream).float(0);
  }

  // A share takes the seats of the lowest ranks, which their keys alone decide, up to the
  // exact count. Another number of seats can add or drop only those next to that limit.
  let selected: readonly ICandidate[] = available;
  if (available.length > desiredCount) {
    const kept: ReadonlySet<ICandidate> = new Set(
      available
        .map((seat) => ({ seat, rank: draw(seat.key, "select") }))
        .sort((a, b) => a.rank - b.rank || compareCodeUnits(a.seat.key, b.seat.key))
        .slice(0, desiredCount)
        .map(({ seat }) => seat),
    );
    // Slots follow the declared order of the seats.
    selected = available.filter((seat) => kept.has(seat));
  }

  let totalWeight: number = 0;
  const shares: { readonly id: string; readonly through: number }[] = [];
  for (const { id, weight } of prototypes)
    if (weight > 0) shares.push({ id, through: (totalWeight += weight) });
  const lastPrototype: string = shares.at(-1)?.id ?? prototypes[0]?.id ?? "default";
  function choosePrototype(key: string): string {
    if (shares.length < 2) return lastPrototype;
    const ticket: number = draw(key, "prototype") * totalWeight;
    return shares.find(({ through }) => ticket < through)?.id ?? lastPrototype;
  }
  const { variation } = population;
  function between(key: string, stream: string, min: number, max: number): number {
    return max > min ? min + draw(key, stream) * (max - min) : min;
  }
  function chooseScale(key: string): number {
    return variation?.scale === undefined
      ? 1
      : between(key, "scale", variation.scale.min, variation.scale.max);
  }
  /** What the key draws of a member beside its prototype. A range of one value draws nothing. */
  function dress(key: string, scale: number): seatPlacePopulation.IDress {
    const { scale3: axes, palette = [], visibleProbability, traits = [] } = variation ?? {};
    const swatch: string | undefined =
      palette[palette.length > 1 ? Math.floor(draw(key, "palette") * palette.length) : 0];
    return {
      scale: axes === undefined
        ? { x: scale, y: scale, z: scale }
        : {
            x: between(key, "scale.x", axes.min.x, axes.max.x),
            y: between(key, "scale.y", axes.min.y, axes.max.y),
            z: between(key, "scale.z", axes.min.z, axes.max.z),
          },
      ...(swatch !== undefined && { palette: swatch }),
      ...(visibleProbability !== undefined && {
        visible: draw(key, "visible") < visibleProbability,
      }),
      ...(traits.length > 0 && {
        traits: Object.fromEntries(
          traits.map(({ name, min, max }): [string, number] => [
            name,
            between(key, `trait.${name}`, min, max),
          ]),
        ),
      }),
    };
  }

  // A slot stays empty while its hero stands, on [from, to), and nobody else moves.
  const heroSlots: Set<number> = new Set();
  for (const { slot, from, to } of population.heroes ?? [])
    if ((from === undefined || second >= from) && (to === undefined || second < to))
      heroSlots.add(slot);

  const members: seatPlacePopulation.IMember[] = [];
  const reservedHeroSlots: number[] = [];
  const countsByPrototype = new Map<string, number>();
  selected.forEach(({ key, frame }, slot): void => {
    if (heroSlots.has(slot)) {
      reservedHeroSlots.push(slot);
      return;
    }
    const prototype: string = choosePrototype(key);
    const scale: number = chooseScale(key);
    members.push({
      slot,
      region: regionKey,
      key,
      address: `${regionKey}/${key}`,
      frame,
      prototype,
      scale,
      dress: dress(key, scale),
    });
    countsByPrototype.set(prototype, (countsByPrototype.get(prototype) ?? 0) + 1);
  });

  return {
    totalSelected: selected.length,
    members,
    reservedHeroSlots,
    excluded,
    countedSets: prototypes.map(({ id, model }) => ({
      prototypeId: id,
      model,
      count: countsByPrototype.get(id) ?? 0,
    })),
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
    readonly dress: IDress;
  }

  /**
   * What an explicit layout can state of a member beside its place and prototype. It
   * follows from the key of the seat, so an edit of other seats keeps it.
   */
  export type IDress = Pick<
    IAutoMovieExplicitInstanceTransform,
    "scale" | "visible" | "palette" | "traits"
  >;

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
    /**
     * Keys of the sites where nobody may stand, in their order. Without a share the
     * search ends at the last seat that the count needs and names none after it.
     */
    readonly excluded: readonly string[];
    /** Counted prototype sets ready for Film views. */
    readonly countedSets: readonly ICountedSet[];
  }
}
