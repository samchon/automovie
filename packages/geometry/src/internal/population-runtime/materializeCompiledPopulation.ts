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
  IAutoMovieVector3,
  IAutoMovieWorldRoute,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieGeometryTransform } from "../../math/algebra/AutoMovieGeometryTransform";
import { AutoMovieGeometryPopulationChunkSize } from "../../populationRuntime/AutoMovieGeometryPopulationChunkSize";
import { AutoMovieGeometryCanonicalJson } from "../../text/AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryTextDigest } from "../../text/AutoMovieGeometryTextDigest";
import type { IPopulationPreparedLayouts } from "../population-formation/IPopulationPreparedLayouts";
import { createPreparedLayouts } from "../population-formation/createPreparedLayouts";
import { prepareFormationPlacement } from "../population-formation/prepareFormationPlacement";
import { preparePopulationFrame } from "../population-formation/preparePopulationFrame";
import { prepareReadGroundHeight } from "../world-surface-height/prepareReadGroundHeight";
import type { TellPopulation } from "./TellPopulation";
import { admitPopulation } from "./admitPopulation";
import { compiledPopulationRepresentation } from "./compiledPopulationRepresentation";
import { createCompiledSlotSummary } from "./createCompiledSlotSummary";
import { preparePopulationSlot } from "./preparePopulationSlot";
import { reachesFootprint } from "./reachesFootprint";
import { summarizeCompiledSlotChunks } from "./summarizeCompiledSlotChunks";

/**
 * Compile one population as it can be placed. What its design asked beyond that
 * goes to `tell`; without it the first fault throws.
 */
export function materializeCompiledPopulation(
  props: IAutoMovieMaterializeCompiledPopulation.IProps,
  tell?: TellPopulation,
): IAutoMovieCompiledPopulation {
  const placeRoutes: IAutoMovieWorldRoute[] = props.place?.ways
    ? [...props.place.ways.entries()].map(([id, pts]) => ({
        id,
        width: 2,
        waypoints: pts.map((p) => ({ x: p.x, z: p.z })),
      }))
    : [];
  const routes: readonly IAutoMovieWorldRoute[] =
    props.world?.routes && props.world.routes.length > 0
      ? props.world.routes
      : placeRoutes;
  // Request-scoped prepared layout tables shared once across admission, grounding, chunks, and hero slots.
  const prepared: IPopulationPreparedLayouts = createPreparedLayouts();
  const design: ReturnType<typeof admitPopulation> = admitPopulation(
    props.population,
    routes,
    tell,
    prepared,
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

  // Evaluate each slot's ungrounded world position once using the scatter/grid tables prepared during admission.
  const unclonedPlacement: IAutoMoviePopulationPlacement = {
    id: design.id,
    count: design.count,
    layout: design.layout,
    ...(design.blocks && { blocks: design.blocks }),
    anchor: { x: design.anchor.x, y: design.anchor.y, z: design.anchor.z },
    facingDeg: design.facingDeg,
    ...(design.lean !== undefined && { lean: design.lean }),
    seed: design.seed,
    routes,
    ground: [],
  };
  const ungroundedReader = prepareFormationPlacement(
    unclonedPlacement,
    preparePopulationFrame(unclonedPlacement).world,
    prepared,
  );
  const slotPositions: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    design.count,
  );
  const surfaces: readonly IAutoMovieWorldSurface[] =
    props.world?.surfaces ?? [];
  const needGroundFilter: boolean =
    design.grounded === true && surfaces.length > 0;
  const ungroundedSummary = needGroundFilter
    ? createCompiledSlotSummary()
    : null;
  for (let slot: number = 0; slot < design.count; ++slot) {
    const point: IAutoMovieVector3 = ungroundedReader(slot);
    slotPositions[slot] = point;
    ungroundedSummary?.add(point);
  }
  const groundSurfaces: IAutoMovieWorldSurface[] =
    ungroundedSummary !== null
      ? surfaces.filter(({ polygon }): boolean =>
          reachesFootprint(polygon, ungroundedSummary.finish().bounds),
        )
      : [];
  if (groundSurfaces.length > 0) {
    const height = prepareReadGroundHeight(groundSurfaces);
    const datum: number | null = height({
      x: design.anchor.x,
      z: design.anchor.z,
    });
    if (datum !== null) {
      for (let slot: number = 0; slot < design.count; ++slot) {
        const at: IAutoMovieVector3 = slotPositions[slot]!;
        const here: number | null = height({ x: at.x, z: at.z });
        if (here !== null)
          slotPositions[slot] = { x: at.x, y: at.y + (here - datum), z: at.z };
      }
    }
  } else if (
    (design.grounded === true || props.population.place?.ground === true) &&
    props.place?.groundAt
  ) {
    const sampleGround = props.place.groundAt;
    const datumSample = sampleGround(design.anchor.x, design.anchor.z);
    if (datumSample !== null) {
      for (let slot: number = 0; slot < design.count; ++slot) {
        const at: IAutoMovieVector3 = slotPositions[slot]!;
        const here = sampleGround(at.x, at.z);
        if (here !== null) {
          slotPositions[slot] = {
            x: at.x,
            y: at.y + (here.y - datumSample.y),
            z: at.z,
          };
        }
      }
    }
  }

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
      ground:
        groundSurfaces.length > 0 ? structuredClone(groundSurfaces) : [],
      variation: structuredClone(design.variation),
      prototypes,
    };
  const readSlotPosition = (slot: number): IAutoMovieVector3 =>
    slotPositions[slot]!;
  const { chunks, summary } = summarizeCompiledSlotChunks(
    design.count,
    AutoMovieGeometryPopulationChunkSize,
    readSlotPosition,
  );
  const read = preparePopulationSlot(members, readSlotPosition);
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
