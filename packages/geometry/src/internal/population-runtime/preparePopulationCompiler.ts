import type {
  IAutoMovieCompiledFormationHero,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledPopulation,
  IAutoMovieInstancePrototypeDesign,
  IAutoMovieMaterializeCompiledPopulation,
  IAutoMoviePopulationChunk,
  IAutoMoviePopulationDesign,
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
import type { TellPopulation } from "./TellPopulation";
import { admitPopulation } from "./admitPopulation";
import { prepareFootprintReach } from "./prepareFootprintReach";
import { prepareInstanceTransform } from "./prepareInstanceTransform";
import { preparePopulationRepresentation } from "./preparePopulationRepresentation";
import { preparePopulationTerrain } from "./preparePopulationTerrain";
import { sharePopulationGround } from "./sharePopulationGround";
import { statedPopulationMember } from "./statedPopulationMember";
import { summarizeCompiledSlotChunks } from "./summarizeCompiledSlotChunks";

/** Share the route inventory and model measurements within one compilation. */
export function preparePopulationCompiler(
  context: IAutoMovieMaterializeCompiledPopulation.IContext,
): (population: IAutoMoviePopulationDesign, tell?: TellPopulation) => IAutoMovieCompiledPopulation {
  const routes: readonly IAutoMovieWorldRoute[] =
    context.world?.routes?.length
      ? context.world.routes
      : context.place?.ways === undefined
        ? []
        : Array.from(context.place.ways, ([id, points]): IAutoMovieWorldRoute => ({
            id,
            width: 2,
            waypoints: points.map(({ x, z }) => ({ x, z })),
          }));
  let prepareGround: ReturnType<typeof sharePopulationGround> | undefined;
  let footprints: Map<IAutoMovieWorldSurface["polygon"], ReturnType<typeof prepareFootprintReach>> | undefined;
  const represent = preparePopulationRepresentation(
    context.models ?? new Map(),
    context.projectionRadii ?? new Map(),
  );
  return (population, tell): IAutoMovieCompiledPopulation => {
    const prepared: IPopulationPreparedLayouts = createPreparedLayouts({
      anchor: population.anchor,
      facingDeg: population.facingDeg,
      routes,
    });
    const design = admitPopulation(population, routes, tell, prepared);
    let projectionRadius: number = 0;
    function compilePrototype({
      id, model, weight, lod,
    }: IAutoMovieInstancePrototypeDesign): IAutoMovieCompiledInstancePrototype {
      const bound = represent(model, lod ?? [], tell);
      projectionRadius = Math.max(projectionRadius, bound.projectionRadius);
      return { id, model, weight, ...bound };
    }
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
    const placement: IAutoMoviePopulationPlacement = {
      id: design.id,
      count: design.count,
      layout: design.layout,
      ...(design.blocks && { blocks: design.blocks }),
      anchor: { x: design.anchor.x, y: design.anchor.y, z: design.anchor.z },
      facingDeg: design.facingDeg,
      ...(design.lean !== undefined && { lean: design.lean }),
      seed: design.seed,
      routes,
    };
    const place = prepareFormationPlacement(
      placement, prepared.frame!.world, prepared,
    );
    const surfaces: readonly IAutoMovieWorldSurface[] = design.grounded
      ? context.world?.surfaces ?? []
      : [];
    let read = (slot: number): IAutoMovieVector3 => place(slot);
    let ground: IAutoMovieWorldSurface[] = [];
    if (surfaces.length > 0) {
      // Surface selection needs all XZ extrema before any member is lifted.
      const positions: IAutoMovieVector3[] = new Array(design.count);
      const min: IAutoMovieVector3 = { x: Infinity, y: 0, z: Infinity };
      const max: IAutoMovieVector3 = { x: -Infinity, y: 0, z: -Infinity };
      for (let slot: number = 0; slot < design.count; ++slot) {
        const point: IAutoMovieVector3 = place(slot);
        positions[slot] = point;
        min.x = Math.min(min.x, point.x);
        max.x = Math.max(max.x, point.x);
        min.z = Math.min(min.z, point.z);
        max.z = Math.max(max.z, point.z);
      }
      const distinct = (footprints ??= new Map());
      const { anchor } = placement;
      ground = surfaces.filter(({ polygon }): boolean => {
        let touches = distinct.get(polygon);
        if (touches === undefined) {
          touches = prepareFootprintReach(polygon);
          distinct.set(polygon, touches);
        }
        return touches(min, max) || touches(anchor, anchor);
      });
      read = (slot): IAutoMovieVector3 => positions[slot]!;
    }
    const ordered = [...design.heroes].sort((left, right) => left.slot - right.slot);
    const transform = ordered.length === 0 ? undefined : prepareInstanceTransform({
      ...placement,
      variation: design.variation,
      prototypes,
    }, prepared);
    const terrain = preparePopulationTerrain(
      { ...placement, ground }, true, transform !== undefined,
      ground.length === 0 ? undefined : (prepareGround ??= sharePopulationGround()),
    );
    const groundAt = ground.length === 0 && (design.grounded || population.place?.ground)
      ? context.place?.groundAt
      : undefined;
    const datum = groundAt?.(design.anchor.x, design.anchor.z) ?? null;
    const heroes: IAutoMovieCompiledFormationHero[] = [];
    const { chunks, summary } = summarizeCompiledSlotChunks(
      design.count,
      AutoMovieGeometryPopulationChunkSize,
      (slot): IAutoMovieVector3 => {
        const point: IAutoMovieVector3 = read(slot);
        const hero = ordered[heroes.length];
        const normal: IAutoMovieVector3 | null = terrain(point, hero?.slot === slot);
        if (datum !== null && groundAt !== undefined &&
            (point.x !== placement.anchor.x || point.z !== placement.anchor.z)) {
          const here = groundAt(point.x, point.z);
          if (here !== null) point.y += here.y - datum.y;
        }
        if (hero?.slot === slot && transform !== undefined) {
          const { rotation, scale3 } = transform(
            slot, normal, statedPopulationMember(placement, slot),
          );
          heroes.push({
            slot,
            actor: hero.actor,
            transform: AutoMovieGeometryTransform.of(point, rotation, { ...scale3 }),
          });
        }
        return point;
      },
    );
    const ranges: IAutoMoviePopulationChunk[] = chunks.map((chunk) => ({
      ...chunk,
      anonymousCount: chunk.count,
    }));
    for (const { slot } of heroes)
      --ranges[Math.floor(slot / AutoMovieGeometryPopulationChunkSize)]!.anonymousCount;
    const core: Omit<IAutoMovieCompiledPopulation, "digest"> = {
      version: 2,
      ...placement,
      layout: structuredClone(design.layout),
      ...(design.blocks && { blocks: structuredClone(design.blocks) }),
      routes: structuredClone([...routes]),
      ground: ground.length === 0 ? [] : structuredClone(ground),
      variation: structuredClone(design.variation),
      prototypes,
      anonymousCount: design.count - heroes.length,
      model: design.model,
      ...summary,
      projectionRadius,
      chunks: ranges,
      heroes,
      lod: base.lod,
    };
    return {
      ...core,
      digest: AutoMovieGeometryTextDigest.sha256(
        AutoMovieGeometryCanonicalJson.canonicalize(core),
      ),
    };
  };
}
