import type {
  AutoMovieFormationCapability,
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationLod,
  IAutoMovieFormationBounds,
  IAutoMovieFormationDesign,
  IAutoMovieFormationGrounding,
  IAutoMovieFormationLayout,
  IAutoMovieMaterializeCompiledFormation,
  IAutoMovieModel,
  IAutoMovieModelLod,
  IAutoMoviePlacementSummary,
  IAutoMovieQuaternion,
  IAutoMovieSummarizeCompiledSlotChunks,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../../math/AutoMovieEngineTransform";
import { mixSeed } from "../../math/internal/mixSeed";
import { renderDigest } from "../../render/internal/renderDigest";
import { AutoMovieEngineCanonicalJson } from "../../text/AutoMovieEngineCanonicalJson";
import { AutoMovieEngineFormationChunkSize } from "../AutoMovieEngineFormationChunkSize";
import { formationSlotPosition } from "../formation/internal/formationSlotPosition";
import { compiledPopulationRepresentation } from "./compiledPopulationRepresentation";
import { summarizeCompiledSlotChunks } from "./summarizeCompiledSlotChunks";
import { summarizeCompiledSlotRange } from "./summarizeCompiledSlotRange";

/*
 * Compile one formation design into its compact, regenerable runtime record.
 *
 * The record stores what regenerates the members rather than the members: the
 * layout, anchor, heading and seed, one bounds and centroid per chunk of
 * AutoMovieEngineFormationChunkSize slots with that chunk's anonymous count
 * once heroes are excluded, each hero's promoted base transform, the anonymous
 * representation tiers the design declares, a measured or fallback member
 * radius, a domain-separated motion phase seed, and a digest of every other
 * field.
 *
 * The terrain it snapshots is the part of the world that can be under a member:
 * the surfaces whose ground-plan extent reaches the footprint measured on level
 * ground, in declared order. Relief moves members up and down, never sideways,
 * so that footprint holds on any terrain, and a unit with nothing under it
 * reuses the level pass as its finished summary.
 *
 * Supplied member radius estimates come from the host as a table. The host owns
 * model geometry and any enclosure proof; this kernel does not verify estimates
 * against geometry. Missing tier estimates borrow the base estimate, then 0.5m.
 * The digest is SHA-256 over canonical JSON v2 computed without a Node
 * built-in, equal to the Node builder's digest of the same canonical bytes.
 */
export function materializeCompiledFormation(
  props: IAutoMovieMaterializeCompiledFormation.IProps,
): IAutoMovieCompiledFormation {
  const formation: IAutoMovieFormationDesign = props.formation;
  const grounded: IMaterializeCompiledFormationGrounded = groundFormation(
    formation,
    props.surfaces ?? [],
  );
  function position(slot: number): IAutoMovieVector3 {
    return formationSlotPosition(grounded.formation, slot);
  }
  const heroes: Set<number> = new Set(
    formation.heroOverrides.map(
      (hero: { slot: number; actor: string }): number => hero.slot,
    ),
  );
  const measured: IAutoMovieSummarizeCompiledSlotChunks.IResult =
    summarizeCompiledSlotChunks(
      formation.count,
      AutoMovieEngineFormationChunkSize,
      position,
    );
  const chunks: IMaterializeCompiledFormationChunk[] = measured.chunks.map(
    (
      chunk: (typeof measured.chunks)[number],
    ): {
      bounds: IAutoMovieFormationBounds;
      centroid: IAutoMovieVector3;
      index: number;
      start: number;
      count: number;
      anonymousCount: number;
    } => {
      const { start, count }: { start: number; count: number } = chunk;
      let anonymousCount: number = count;
      for (const slot of heroes)
        if (slot >= start && slot < start + count) --anonymousCount;
      return { ...chunk, anonymousCount };
    },
  );
  const summary: IMaterializeCompiledFormationSummary =
    grounded.footprint ?? measured.summary;
  const representation: IMaterializeCompiledFormationRepresentation =
    compiledPopulationRepresentation({
      model: formation.model,
      tiers: (formation.lod ?? []).filter(
        (item: IAutoMovieModelLod): boolean => item.tier !== "hero",
      ),
      models: props.models ?? new Map<string, IAutoMovieModel>(),
      projectionRadii: props.projectionRadii ?? new Map<string, number>(),
    });
  const core: IMaterializeCompiledFormationCore = {
    version: 1 as const,
    id: formation.id,
    count: formation.count,
    anonymousCount: formation.count - formation.heroOverrides.length,
    model: formation.model,
    layout: structuredClone(formation.layout),
    anchor: structuredClone(formation.anchor),
    ground: structuredClone(grounded.ground),
    facingDeg: formation.facingDeg,
    seed: formation.seed,
    ...summary,
    projectionRadius: representation.projectionRadius,
    chunks,
    heroes: [...formation.heroOverrides]
      .sort(
        (
          left: { slot: number; actor: string },
          right: { slot: number; actor: string },
        ): number => left.slot - right.slot,
      )
      .map(
        (hero: {
          slot: number;
          actor: string;
        }): {
          slot: number;
          actor: string;
          transform: {
            translation: IAutoMovieVector3;
            rotation: IAutoMovieQuaternion;
            scale: { x: number; y: number; z: number };
          };
        } => ({
          slot: hero.slot,
          actor: hero.actor,
          transform: AutoMovieEngineTransform.of(
            position(hero.slot),
            AutoMovieEngineQuaternion.fromAxisAngle(
              { x: 0, y: 1, z: 0 },
              formation.facingDeg,
            ),
          ),
        }),
      ),
    lod: representation.lod,
    // Phase only. A cycle length compiled here would be a number nothing in the
    // unit produced: cadence is the ground a unit's cues cover, and a seeded
    // period made a halted crowd march in place and a marching one skate.
    phase: {
      seed: mixSeed(formation.seed, 0x70686173),
    },
  };
  return {
    ...core,
    digest: renderDigest(AutoMovieEngineCanonicalJson.canonicalize(core)),
  };
}

/*
 * Bind one formation to the terrain its members stand on.
 *
 * The snapshot is the surfaces whose extent reaches the formation's own
 * footprint, in declared order. Reaching is decided on the ground plan alone: a
 * surface whose XZ extent misses the footprint box cannot be under any member,
 * so dropping it is sound, and keeping the rest whole is what lets a consumer
 * answer heights from the compiled record without the world beside it.
 *
 * The footprint is measured with no terrain, which is exactly right: relief
 * moves members up and down, never sideways, so the ground plan is the same
 * before and after. That flat pass is also the finished summary whenever
 * nothing relieves it, so a production on level ground pays for no extra work.
 */
const groundFormation: (
  formation: IAutoMovieFormationDesign,
  surfaces: readonly IAutoMovieWorldSurface[],
) => IGroundFormationResult = (
  formation: IAutoMovieFormationDesign,
  surfaces: readonly IAutoMovieWorldSurface[],
): IGroundFormationResultShape => {
  const flat: IGroundFormationFlat = { ...formation, ground: [] };
  const footprint: IGroundFormationFootprint = summarizeCompiledSlotRange(
    0,
    formation.count,
    (slot: number): IAutoMovieVector3 => formationSlotPosition(flat, slot),
  );
  const ground: IAutoMovieWorldSurface[] = surfaces.filter(
    (surface: IAutoMovieWorldSurface): boolean =>
      reachesFootprint(surface.polygon, footprint.bounds),
  );
  return ground.length === 0
    ? { formation: flat, ground: [], footprint }
    : { formation: { ...formation, ground }, ground, footprint: null };
};

/*
 * Does a surface footprint's XZ extent reach a formation's XZ extent?
 */
function reachesFootprint(
  polygon: IAutoMovieWorldSurface["polygon"],
  bounds: IAutoMovieCompiledFormation["bounds"],
): boolean {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const point of polygon) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);
  }
  return (
    minX <= bounds.max.x &&
    maxX >= bounds.min.x &&
    minZ <= bounds.max.z &&
    maxZ >= bounds.min.z
  );
}

interface IMaterializeCompiledFormationGrounded {
  formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding;
  ground: IAutoMovieWorldSurface[];
  footprint: IAutoMoviePlacementSummary | null;
}

interface IMaterializeCompiledFormationChunk {
  bounds: IAutoMovieFormationBounds;
  centroid: IAutoMovieVector3;
  index: number;
  start: number;
  count: number;
  anonymousCount: number;
}

interface IMaterializeCompiledFormationSummary {
  bounds: IAutoMovieFormationBounds;
  centroid: IAutoMovieVector3;
}

interface IMaterializeCompiledFormationRepresentation {
  lod: IAutoMovieCompiledFormationLod[];
  projectionRadius: number;
}

interface IMaterializeCompiledFormationCoreChunk {
  bounds: IAutoMovieFormationBounds;
  centroid: IAutoMovieVector3;
  index: number;
  start: number;
  count: number;
  anonymousCount: number;
}

interface IMaterializeCompiledFormationCoreHeroeTransformScale {
  x: number;
  y: number;
  z: number;
}

interface IMaterializeCompiledFormationCorePhase {
  seed: number;
}

interface IGroundFormationResult {
  formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding;
  ground: IAutoMovieWorldSurface[];
  /*
   * The finished summary, or null when terrain still has to relieve it.
   */ footprint: IAutoMoviePlacementSummary | null;
}

interface IGroundFormationFlatHeroOverride {
  slot: number;
  actor: string;
}

interface IGroundFormationFootprint {
  bounds: IAutoMovieFormationBounds;
  centroid: IAutoMovieVector3;
}

interface IMaterializeCompiledFormationCoreHeroeTransform {
  translation: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IMaterializeCompiledFormationCoreHeroeTransformScale;
}

interface IGroundFormationFlat {
  ground: never[];
  id: string;
  model: string;
  count: number;
  layout: IAutoMovieFormationLayout;
  anchor: IAutoMovieVector3;
  facingDeg: number;
  seed: number;
  capabilities: AutoMovieFormationCapability[];
  heroOverrides: Array<IGroundFormationFlatHeroOverride>;
}

interface IMaterializeCompiledFormationCoreHeroe {
  slot: number;
  actor: string;
  transform: IMaterializeCompiledFormationCoreHeroeTransform;
}

interface IMaterializeCompiledFormationCore {
  projectionRadius: number;
  chunks: IMaterializeCompiledFormationCoreChunk[];
  heroes: IMaterializeCompiledFormationCoreHeroe[];
  lod: IAutoMovieCompiledFormationLod[];
  phase: IMaterializeCompiledFormationCorePhase;
  bounds: IAutoMovieFormationBounds;
  centroid: IAutoMovieVector3;
  version: 1;
  id: string;
  count: number;
  anonymousCount: number;
  model: string;
  layout: IAutoMovieFormationLayout;
  anchor: IAutoMovieVector3;
  ground: IAutoMovieWorldSurface[];
  facingDeg: number;
  seed: number;
}

interface IGroundFormationResultShape {
  formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding;
  ground: IAutoMovieWorldSurface[];
  /*
   * The finished summary, or null when terrain still has to relieve it.
   */
  footprint: IAutoMoviePlacementSummary | null;
}
