import {
  AutoMovieGeometryCounterRandomOperations,
  AutoMovieGeometryPopulationRuntime,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentGround,
  IAutoMoviePopulationDesign,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareRidingPlaces } from "./prepareRidingPlaces";
import { ridingPathId } from "./ridingPathId";

/**
 * Resolve a place-bound population's member slots across declared seats/sites,
 * lanes, ground elevation, clear-area exclusions, and timed hero replacements
 * (`#8817`, `#8820`).
 *
 * - Geometry's `seatPlacePopulation` chooses the seats, so a share, a clear area
 *   and a hero on `[from, to)` mean the same here as in a compiled population. A
 *   hero keeps its own seat, and no other member takes one in its place.
 * - Deterministic per-key seed derivation (`hashFnv1a32`) keeps surviving
 *   members stable when an excluded site or clear area changes (`#8820`).
 * - Samples ground elevation and normal once per placed member when `ground`
 *   (or `design.grounded`) is enabled, reusing `ridingTable` when seats, lanes
 *   or ground ride on moving places (`#8811`).
 */
export function preparePlacePopulation(
  props: preparePlacePopulation.IProps,
): preparePlacePopulation.IResult {
  const {
    design,
    second,
    resolveAnchor,
    sampleGround,
    clearBoxes = [],
    ridingTable = null,
  } = props;
  const binding = design.place;
  const sites: readonly IAutoMovieEnvironmentAnchor["path"][] = [
    ...(binding?.sites ?? []),
    ...(binding?.lanes ?? []),
  ];
  if (binding === undefined || sites.length === 0) {
    return { members: [], omittedHeroes: [], excludedSites: [], findings: [] };
  }

  const paths: ReadonlyMap<string, IAutoMovieEnvironmentAnchor["path"]> =
    new Map(sites.map((path) => [ridingPathId(path), path] as const));
  /** Frame of a site at this instant, unless it lies in a box kept clear. */
  function frameOf(key: string): IAutoMovieRigidTransform | undefined {
    const path = paths.get(key);
    const rest: IAutoMovieRigidTransform | null =
      path === undefined ? null : resolveAnchor(path);
    if (path === undefined || rest === null) return undefined;
    const frame: IAutoMovieRigidTransform =
      ridingTable?.transformFrame(path, rest) ?? rest;
    const { x, y, z } = frame.position;
    return clearBoxes.some(
      ({ min, max }) =>
        x >= min.x && x <= max.x &&
        y >= min.y && y <= max.y &&
        z >= min.z && z <= max.z,
    )
      ? undefined
      : frame;
  }

  const findings: string[] = [];
  const seating = AutoMovieGeometryPopulationRuntime.seatPlacePopulation({
    population: { ...design, place: { ...binding, sites } },
    place: { sites: { keys: () => paths.keys(), get: frameOf } },
    prototypes: [
      { id: "default", model: design.model, weight: 1 },
      ...(design.prototypes ?? []),
    ],
    second,
    tell: ({ message }): void => {
      findings.push(message);
    },
  });

  const shouldGround: boolean = binding.ground === true || design.grounded === true;
  const members: preparePlacePopulation.IMember[] = seating.members.map(
    ({ slot, key, frame, prototype, dress }): preparePlacePopulation.IMember => {
      let position: IAutoMovieVector3 = frame.position;
      let groundNormal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      if (shouldGround && sampleGround !== undefined) {
        if (ridingTable !== null) {
          const posed = ridingTable.sampleGround(paths.get(key)!, position, sampleGround);
          if (posed !== null) {
            position = posed.worldPosition;
            groundNormal = posed.normal;
          }
        } else {
          const ground = sampleGround(position);
          if (ground !== null) {
            position = { x: position.x, y: ground.height, z: position.z };
            groundNormal = ground.normal ?? groundNormal;
          }
        }
      }
      return {
        slot,
        key,
        path: paths.get(key)!,
        prototype,
        dress,
        // Deterministic per-member seed tied to (population id, seed, site key) per #8820.
        seed: AutoMovieGeometryCounterRandomOperations.hashFnv1a32(
          `${design.id}|${design.seed}|${key}`,
        ),
        position,
        rotation: frame.rotation,
        groundNormal,
      };
    },
  );

  const reserved: ReadonlySet<number> = new Set(seating.reservedHeroSlots);
  return {
    members,
    omittedHeroes: (design.heroes ?? [])
      .filter(
        ({ slot, from, to }) =>
          reserved.has(slot) &&
          (from === undefined || second >= from) &&
          (to === undefined || second < to),
      )
      .map(({ slot, actor }) => ({ slot, actor })),
    excludedSites: seating.excluded,
    findings,
  };
}

export namespace preparePlacePopulation {
  export interface IProps {
    readonly design: IAutoMoviePopulationDesign;
    readonly second: number;
    readonly resolveAnchor: (
      path: IAutoMovieEnvironmentAnchor["path"],
    ) => IAutoMovieRigidTransform | null;
    readonly sampleGround?: (
      point: IAutoMovieVector3,
    ) => (Pick<IAutoMovieEnvironmentGround, "height"> & {
      readonly normal?: IAutoMovieVector3;
    }) | null;
    readonly clearBoxes?: readonly {
      readonly min: IAutoMovieVector3;
      readonly max: IAutoMovieVector3;
    }[];
    readonly ridingTable?: prepareRidingPlaces.IPosedTable | null;
  }

  export interface IMember {
    readonly slot: number;
    readonly key: string;
    /** Path of the site behind the key. */
    readonly path: IAutoMovieEnvironmentAnchor["path"];
    /** Id of the prototype that its key draws. */
    readonly prototype: string;
    /** Scale and appearance that its key draws. */
    readonly dress: ReturnType<
      typeof AutoMovieGeometryPopulationRuntime.seatPlacePopulation
    >["members"][number]["dress"];
    readonly seed: number;
    readonly position: IAutoMovieVector3;
    readonly rotation: IAutoMovieRigidTransform["rotation"];
    readonly groundNormal: IAutoMovieVector3;
  }

  export interface IResult {
    readonly members: readonly IMember[];
    /** Heroes whose own seats stay empty at this second. */
    readonly omittedHeroes: readonly {
      readonly slot: number;
      readonly actor: string;
    }[];
    /** Sites where nobody may stand, as far as the choice of seats reached. */
    readonly excludedSites: readonly string[];
    /** What the seating could not follow, such as more members than free sites. */
    readonly findings: readonly string[];
  }
}
