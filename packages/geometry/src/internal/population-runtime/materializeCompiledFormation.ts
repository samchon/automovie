import { AutoMovieGeometryCanonicalJson } from "../../text/AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryFormationChunkSize } from "../../populationRuntime/AutoMovieGeometryFormationChunkSize";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRenderTarget } from "../../render/AutoMovieGeometryRenderTarget";
import { AutoMovieGeometryTransform } from "../../math/algebra/AutoMovieGeometryTransform";
import type {
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationHero,
  IAutoMovieCompiledPopulationRepresentation,
  IAutoMovieFormationChunk,
  IAutoMovieFormationDesign,
  IAutoMovieMaterializeCompiledFormation,
  IAutoMovieModel,
  IAutoMovieModelLod,
  IAutoMoviePlacementSummary,
  IAutoMovieSummarizeCompiledSlotChunks,
} from "@automovie/interface";

import type { IGroundedFormation } from "./IGroundedFormation";
import { admitFormationHeroes } from "./admitFormationHeroes";
import { compiledPopulationRepresentation } from "./compiledPopulationRepresentation";
import { groundFormation } from "./groundFormation";
import { summarizeCompiledSlotChunks } from "./summarizeCompiledSlotChunks";

const mixSeed = AutoMovieGeometryMath.mixSeed;
const prepareFormationSlotPosition = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition;
const of = AutoMovieGeometryTransform.of;
const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

export function materializeCompiledFormation(
  props: IAutoMovieMaterializeCompiledFormation.IProps,
): IAutoMovieCompiledFormation {
  const formation: IAutoMovieFormationDesign = props.formation;
  const heroes: ReadonlySet<number> = admitFormationHeroes(formation);
  const grounded: IGroundedFormation = groundFormation(
    formation,
    props.surfaces ?? [],
  );
  const position = prepareFormationSlotPosition(grounded.formation);
  const measured: IAutoMovieSummarizeCompiledSlotChunks.IResult =
    summarizeCompiledSlotChunks(
      formation.count,
      AutoMovieGeometryFormationChunkSize,
      position,
    );
  const chunks: IAutoMovieFormationChunk[] = measured.chunks.map(
    (
      chunk: IAutoMovieSummarizeCompiledSlotChunks.IResultChunk,
    ): IAutoMovieFormationChunk => {
      const { start, count }: { start: number; count: number } = chunk;
      let anonymousCount: number = count;
      for (const slot of heroes)
        if (slot >= start && slot < start + count) --anonymousCount;
      return { ...chunk, anonymousCount };
    },
  );
  const summary: IAutoMoviePlacementSummary =
    grounded.footprint ?? measured.summary;
  const representation: IAutoMovieCompiledPopulationRepresentation.IResult =
    compiledPopulationRepresentation({
      model: formation.model,
      tiers: (formation.lod ?? []).filter(
        (item: IAutoMovieModelLod): boolean => item.tier !== "hero",
      ),
      models: props.models ?? new Map<string, IAutoMovieModel>(),
      projectionRadii: props.projectionRadii ?? new Map<string, number>(),
    });
  const yaw = prepareAxisAngle({ x: 0, y: 1, z: 0 })(formation.facingDeg);
  const core: Omit<IAutoMovieCompiledFormation, "digest"> = {
    version: 1 as const,
    id: formation.id,
    count: formation.count,
    anonymousCount: formation.count - formation.heroOverrides.length,
    model: formation.model,
    layout:
      formation.layout.kind === "scatter"
        ? { ...formation.layout }
        : {
            ...formation.layout,
            ...(formation.layout.kind === "arc"
              ? {}
              : { spacing: { ...formation.layout.spacing } }),
            ...(formation.layout.dressing === undefined
              ? {}
              : { dressing: { ...formation.layout.dressing } }),
          },
    ...(formation.blocks === undefined
      ? {}
      : { blocks: structuredClone(formation.blocks) }),
    anchor: {
      x: formation.anchor.x,
      y: formation.anchor.y,
      z: formation.anchor.z,
    },
    ground:
      grounded.ground.length === 0 ? [] : structuredClone(grounded.ground),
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
        (
          hero: { slot: number; actor: string },
        ): IAutoMovieCompiledFormationHero => ({
          slot: hero.slot,
          actor: hero.actor,
          transform: of(position(hero.slot), { ...yaw }),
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
    digest: AutoMovieGeometryRenderTarget.autoMovieRenderDigest(
      AutoMovieGeometryCanonicalJson.canonicalize(core),
    ),
  };
}
