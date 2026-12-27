import type {
  IAutoMovieCompiledFormationHero,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledPopulation,
  IAutoMovieInstancePrototypeDesign,
  IAutoMovieMaterializeCompiledPopulation,
  IAutoMovieModel,
  IAutoMoviePopulationChunk,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationMembers,
  IAutoMoviePopulationPlacement,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import { AutoMovieGeometryTransform } from "../../math/algebra/AutoMovieGeometryTransform";
import { AutoMovieGeometryPopulationChunkSize } from "../../populationRuntime/AutoMovieGeometryPopulationChunkSize";
import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { AutoMovieGeometryCanonicalJson } from "../../text/AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryTextDigest } from "../../text/AutoMovieGeometryTextDigest";
import type { TellPopulation } from "./TellPopulation";
import { admitPopulation } from "./admitPopulation";
import { compiledPopulationRepresentation } from "./compiledPopulationRepresentation";
import { groundPopulation } from "./groundPopulation";
import { preparePopulationSlot } from "./preparePopulationSlot";
import { summarizeCompiledSlotChunks } from "./summarizeCompiledSlotChunks";

/**
 * Compile one population as it can be placed. What its design asked beyond that
 * goes to `tell`; without it the first fault throws.
 */
export function materializeCompiledPopulation(
  props: IAutoMovieMaterializeCompiledPopulation.IProps,
  tell?: TellPopulation,
): IAutoMovieCompiledPopulation {
  const routes: readonly IAutoMovieWorldRoute[] = props.world?.routes ?? [];
  const design: ReturnType<typeof admitPopulation> = admitPopulation(
    props.population,
    routes,
    tell,
  );
  const models: ReadonlyMap<string, IAutoMovieModel> =
    props.models ?? new Map<string, IAutoMovieModel>();
  const projectionRadii: ReadonlyMap<string, number> =
    props.projectionRadii ?? new Map<string, number>();
  function compilePrototype({
    id,
    model,
    weight,
    lod,
  }: IAutoMovieInstancePrototypeDesign): IAutoMovieCompiledInstancePrototype {
    return {
      id,
      model,
      weight,
      ...compiledPopulationRepresentation(
        { model, tiers: lod ?? [], models, projectionRadii },
        tell,
      ),
    };
  }
  // The model of the population heads the table, so the prototype of every slot is in it.
  const base: IAutoMovieCompiledInstancePrototype = compilePrototype({
    id: "default",
    model: design.model,
    weight: 1,
    ...(design.lod && { lod: design.lod }),
  });
  const prototypes: IAutoMovieCompiledInstancePrototype[] = [
    base,
    ...(design.prototypes ?? []).map(compilePrototype),
  ];

  const placement: IAutoMoviePopulationPlacement &
    Pick<IAutoMovieCompiledPopulation, "routes"> = {
      id: design.id,
      count: design.count,
      layout: structuredClone(design.layout),
      ...(design.blocks && { blocks: structuredClone(design.blocks) }),
      anchor: { x: design.anchor.x, y: design.anchor.y, z: design.anchor.z },
      facingDeg: design.facingDeg,
      ...(design.lean !== undefined && { lean: design.lean }),
      seed: design.seed,
      routes: structuredClone([...routes]),
    };
  const members: IAutoMoviePopulationMembers &
    Pick<IAutoMovieCompiledPopulation, "routes" | "ground"> = {
      ...placement,
      ground: design.grounded
        ? structuredClone(
            groundPopulation(placement, props.world?.surfaces ?? []),
          )
        : [],
      variation: structuredClone(design.variation),
      prototypes,
    };
  const { chunks, summary } = summarizeCompiledSlotChunks(
    design.count,
    AutoMovieGeometryPopulationChunkSize,
    AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(members),
  );
  const read = preparePopulationSlot(members);
  const core: Omit<IAutoMovieCompiledPopulation, "digest"> = {
    version: 2,
    ...members,
    prototypes,
    anonymousCount: design.count - design.heroes.length,
    model: design.model,
    ...summary,
    projectionRadius: Math.max(
      ...prototypes.map(({ projectionRadius }): number => projectionRadius),
    ),
    chunks: chunks.map(
      (chunk): IAutoMoviePopulationChunk => ({
        ...chunk,
        anonymousCount:
          chunk.count -
          design.heroes.filter(
            ({ slot }): boolean =>
              slot >= chunk.start && slot < chunk.start + chunk.count,
          ).length,
      }),
    ),
    heroes: [...design.heroes]
      .sort((left, right): number => left.slot - right.slot)
      .map(
        ({
          slot,
          actor,
        }: IAutoMoviePopulationDesign.IHero): IAutoMovieCompiledFormationHero => {
          const { position, rotation, scale3 } = read(slot);
          return {
            slot,
            actor,
            transform: AutoMovieGeometryTransform.of(position, rotation, {
              ...scale3,
            }),
          };
        },
      ),
    lod: base.lod,
  };
  return {
    ...core,
    digest: AutoMovieGeometryTextDigest.sha256(
      AutoMovieGeometryCanonicalJson.canonicalize(core),
    ),
  };
}
