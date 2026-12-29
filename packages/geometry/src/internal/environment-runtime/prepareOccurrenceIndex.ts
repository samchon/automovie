import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { collisionIndex } from "./collisionIndex";

/**
 * Prepare the Geometry occurrence bounds index over compiled placements using the
 * single existing `collisionIndex` (no second index) for shot-scoped preparation,
 * multi-pass culling, contact, and sound queries (#8819).
 *
 * Conservative admission rules:
 * - An occurrence with `bounds === null` (unknown bounds) is ALWAYS retained.
 * - Any pass whose volume is `null` (unbounded, e.g. panoramic or light/probe with no reach)
 *   retains ALL occurrences with zero BVH probes.
 * - Proven opaque cover (`#8791`) hides an occurrence ONLY when every active pass is a
 *   beauty pass; structural, panoramic, shadow, probe, and reflection passes whose volumes
 *   intersect the occurrence always retain it.
 */
export function prepareOccurrenceIndex(
  placements: readonly IAutoMovieCompiledEnvironment["placements"][number][],
): prepareOccurrenceIndex.IIndex {
  type Placement = IAutoMovieCompiledEnvironment["placements"][number];
  const bounded: (Placement & { readonly bounds: IAutoMovieWorldBounds })[] = [];
  const unbounded: Placement[] = [];
  const allUnique: Placement[] = [];
  const seenInit = new Set<string>();
  let hasDuplicateIds: boolean = false;

  for (const placement of placements) {
    if (seenInit.has(placement.id)) {
      hasDuplicateIds = true;
    } else {
      seenInit.add(placement.id);
      allUnique.push(placement);
    }
    if (placement.bounds !== null) {
      bounded.push(placement as Placement & { readonly bounds: IAutoMovieWorldBounds });
    } else {
      unbounded.push(placement);
    }
  }

  const queryBounds = bounded.length > 0 ? collisionIndex(bounded) : null;

  const queryVolume = (
    volume: IAutoMovieWorldBounds,
    onCandidateRead?: (id: string) => void,
  ): readonly Placement[] => {
    const out: Placement[] = [...unbounded];
    if (queryBounds !== null) {
      for (const hit of queryBounds(volume)) {
        onCandidateRead?.(hit.id);
        out.push(hit);
      }
    }
    return out;
  };

  const selectForShot = (
    props: prepareOccurrenceIndex.IShotQuery,
  ): readonly Placement[] => {
    // Unknown passes -> conservatively keep all placements in declared order.
    if (props.passes.length === 0) return [...placements];

    // Check upfront for any unbounded pass (`volume === null`, e.g. panoramic) so
    // earlier bounded passes perform zero wasted BVH probes.
    for (const pass of props.passes) {
      if (pass.volume === null) {
        return [...allUnique];
      }
    }

    // Single bounded pass with zero unbounded placements and unique ids needs no dedup Set.
    if (
      props.passes.length === 1 &&
      unbounded.length === 0 &&
      !hasDuplicateIds
    ) {
      if (queryBounds === null) return [];
      const pass = props.passes[0]!;
      const hits = queryBounds(pass.volume!);
      const out: Placement[] = [];
      for (const hit of hits) {
        props.onCandidateRead?.(hit.id);
        if (pass.kind === "beauty" && props.provenBeautyHidden?.has(hit.id)) {
          continue;
        }
        out.push(hit);
      }
      return out;
    }

    const keptIds = new Set<string>();
    const kept: Placement[] = [];
    const add = (p: Placement): void => {
      if (keptIds.has(p.id)) return;
      keptIds.add(p.id);
      kept.push(p);
    };

    // Unknown-bounds occurrences are always conservatively retained.
    for (const u of unbounded) add(u);

    for (const pass of props.passes) {
      if (queryBounds === null) continue;
      for (const hit of queryBounds(pass.volume!)) {
        props.onCandidateRead?.(hit.id);
        // Opaque cover hides an occurrence ONLY in beauty passes (never structural/shadow/probe/reflection/panoramic).
        if (pass.kind === "beauty" && props.provenBeautyHidden?.has(hit.id)) {
          continue;
        }
        add(hit);
      }
    }

    return kept;
  };

  return {
    totalCount: placements.length,
    boundedCount: bounded.length,
    unboundedCount: unbounded.length,
    queryVolume,
    selectForShot,
  };
}

export namespace prepareOccurrenceIndex {
  /** Pass category governing conservative volume & cover retention (#8819). */
  export type PassKind =
    | "beauty"
    | "structural"
    | "panoramic"
    | "shadow"
    | "probe"
    | "reflection";

  /** One pass's conservative world volume across a shot's interval (`null` = unbounded). */
  export interface IPassVolume {
    readonly kind: PassKind;
    readonly volume: IAutoMovieWorldBounds | null;
  }

  /** Request for the conservative set of placements a shot may need across all its passes. */
  export interface IShotQuery {
    readonly passes: readonly IPassVolume[];
    /** Placement ids proven behind closed opaque cover by `#8791` (applies to beauty passes only). */
    readonly provenBeautyHidden?: ReadonlySet<string>;
    readonly onCandidateRead?: (placementId: string) => void;
  }

  /** Prepared occurrence index backed by `collisionIndex` (#8819). */
  export interface IIndex {
    readonly totalCount: number;
    readonly boundedCount: number;
    readonly unboundedCount: number;
    /** Query placements overlapping one world AABB (e.g. contact or sound queries). */
    readonly queryVolume: (
      volume: IAutoMovieWorldBounds,
      onCandidateRead?: (placementId: string) => void,
    ) => readonly IAutoMovieCompiledEnvironment["placements"][number][];
    /** Return the conservative deduplicated list of placements required across a shot's passes. */
    readonly selectForShot: (
      props: IShotQuery,
    ) => readonly IAutoMovieCompiledEnvironment["placements"][number][];
  }
}
