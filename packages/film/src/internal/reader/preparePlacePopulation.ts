import {
  AutoMovieGeometryCounterRandomOperations,
  AutoMovieGeometryVector3,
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
 * - Deterministic per-key seed derivation (`hashFnv1a32`) keeps surviving
 *   members stable when an excluded site or clear area changes (`#8820`).
 * - Honors timed hero slot handoff (`hero.from <= second < hero.to`) so a crowd
 *   slot and its hero actor never both occupy the same slot at the same instant.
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
  if (binding === undefined) {
    return { members: [], omittedHeroes: [], excludedSites: [] };
  }

  const clearSet: Set<string> = new Set(
    (binding.clearAreas ?? []).map(ridingPathId),
  );

  // Active hero slots at `second` suppress the crowd member for that slot.
  const activeHeroSlots: Set<number> = new Set();
  const omittedHeroes: { readonly slot: number; readonly actor: string }[] = [];
  for (const hero of design.heroes ?? []) {
    const started: boolean = hero.from === undefined || second >= hero.from;
    const ended: boolean = hero.to !== undefined && second >= hero.to;
    if (started && !ended) {
      activeHeroSlots.add(hero.slot);
      omittedHeroes.push({ slot: hero.slot, actor: hero.actor });
    }
  }

  const candidatePaths: readonly (readonly [string, ...string[]])[] = [
    ...(binding.sites ?? []),
    ...(binding.lanes ?? []),
  ];
  const targetCount: number =
    binding.share !== undefined
      ? Math.max(
          0,
          Math.min(
            design.count,
            Math.floor(candidatePaths.length * Math.max(0, Math.min(1, binding.share))),
          ),
        )
      : Math.min(design.count, candidatePaths.length);

  const shouldGround: boolean = binding.ground === true || design.grounded === true;
  const members: preparePlacePopulation.IMember[] = [];
  const excludedSites: string[] = [];

  for (let slot: number = 0; slot < candidatePaths.length; ++slot) {
    if (members.length >= targetCount) break;
    const sitePath = candidatePaths[slot]!;
    const key: string = ridingPathId(sitePath);
    if (clearSet.has(key)) {
      excludedSites.push(key);
      continue;
    }
    const restAnchor: IAutoMovieRigidTransform | null = resolveAnchor(sitePath);
    if (restAnchor === null) {
      excludedSites.push(key);
      continue;
    }
    const anchor: IAutoMovieRigidTransform =
      ridingTable !== null
        ? ridingTable.transformFrame(sitePath, restAnchor)
        : restAnchor;
    const pos: IAutoMovieVector3 = anchor.position;
    const inClearBox: boolean = clearBoxes.some(
      (box) =>
        pos.x >= box.min.x &&
        pos.x <= box.max.x &&
        pos.y >= box.min.y &&
        pos.y <= box.max.y &&
        pos.z >= box.min.z &&
        pos.z <= box.max.z,
    );
    if (inClearBox) {
      excludedSites.push(key);
      continue;
    }
    if (activeHeroSlots.has(slot)) continue;

    let finalPos: IAutoMovieVector3 = pos;
    let groundNormal: IAutoMovieVector3 | null = null;
    if (shouldGround && sampleGround !== undefined) {
      if (ridingTable !== null) {
        const posedGround = ridingTable.sampleGround(sitePath, pos, sampleGround);
        if (posedGround !== null) {
          finalPos = posedGround.worldPosition;
          groundNormal = posedGround.normal;
        }
      } else {
        const ground = sampleGround(pos);
        if (ground !== null) {
          finalPos = { x: pos.x, y: ground.height, z: pos.z };
          groundNormal = ground.normal ?? null;
        }
      }
    }

    // Deterministic per-member seed tied to (population id, seed, site key) per #8820.
    const memberSeed: number =
      AutoMovieGeometryCounterRandomOperations.hashFnv1a32(
        `${design.id}|${design.seed}|${key}`,
      );
    members.push({
      slot,
      key,
      seed: memberSeed,
      position: finalPos,
      rotation: anchor.rotation,
      groundNormal:
        groundNormal ??
        AutoMovieGeometryVector3.normalize({ x: 0, y: 1, z: 0 }),
    });
  }

  return { members, omittedHeroes, excludedSites };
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
    readonly seed: number;
    readonly position: IAutoMovieVector3;
    readonly rotation: IAutoMovieRigidTransform["rotation"];
    readonly groundNormal: IAutoMovieVector3;
  }

  export interface IResult {
    readonly members: readonly IMember[];
    readonly omittedHeroes: readonly {
      readonly slot: number;
      readonly actor: string;
    }[];
    readonly excludedSites: readonly string[];
  }
}
