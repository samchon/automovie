import type {
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationHero,
  IAutoMovieCompiledPopulationRepresentation,
  IAutoMovieFormationChunk,
  IAutoMovieFormationDesign,
  IAutoMovieMaterializeCompiledFormation,
  IAutoMovieModel,
  IAutoMoviePlacementSummary,
  IAutoMovieSummarizeCompiledSlotChunks,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryTransform } from "../../math/algebra/AutoMovieGeometryTransform";
import { AutoMovieGeometryFormationChunkSize } from "../../populationRuntime/AutoMovieGeometryFormationChunkSize";
import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { AutoMovieGeometryCanonicalJson } from "../../text/AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryTextDigest } from "../../text/AutoMovieGeometryTextDigest";
import type { IGroundedFormation } from "./IGroundedFormation";
import type { TellPopulation } from "./TellPopulation";
import { admitFormation } from "./admitFormation";
import { compiledPopulationRepresentation } from "./compiledPopulationRepresentation";
import { groundFormation } from "./groundFormation";
import { summarizeCompiledSlotChunks } from "./summarizeCompiledSlotChunks";

const mixSeed = AutoMovieGeometryMath.mixSeed;
const prepareFormationSlotPosition = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition;
const of = AutoMovieGeometryTransform.of;
const prepareFormationSlotRotation = AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation;

/**
 * Compile one formation as it can be placed. What its design asked beyond that
 * goes to `tell`; without it the first fault throws.
 */
export function materializeCompiledFormation(
  props: IAutoMovieMaterializeCompiledFormation.IProps,
  tell?: TellPopulation,
): IAutoMovieCompiledFormation {
  const formation: IAutoMovieFormationDesign = admitFormation(
    props.formation,
    tell,
  );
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
      for (const { slot } of formation.heroOverrides)
        if (slot >= start && slot < start + count) --anonymousCount;
      return { ...chunk, anonymousCount };
    },
  );
  const summary: IAutoMoviePlacementSummary =
    grounded.footprint ?? measured.summary;
  const representation: IAutoMovieCompiledPopulationRepresentation.IResult =
    compiledPopulationRepresentation(
      {
        model: formation.model,
        tiers: formation.lod ?? [],
        models: props.models ?? new Map<string, IAutoMovieModel>(),
        projectionRadii: props.projectionRadii ?? new Map<string, number>(),
      },
      tell,
    );
  const rotation = prepareFormationSlotRotation(grounded.formation);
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
    ...(formation.lean === undefined ? {} : { lean: formation.lean }),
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
        ): IAutoMovieCompiledFormationHero => {
          const at: IAutoMovieVector3 = position(hero.slot);
          return {
            slot: hero.slot,
            actor: hero.actor,
            transform: of(at, rotation(at)),
          };
        },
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
    digest: AutoMovieGeometryTextDigest.sha256(
      AutoMovieGeometryCanonicalJson.canonicalize(core),
    ),
  };
}
