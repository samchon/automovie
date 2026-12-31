import type {
  IAutoMovieCompiledFormationHero,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledPopulation,
  IAutoMovieInstancePrototypeDesign,
  IAutoMovieMaterializeCompiledPopulation,
  IAutoMoviePopulationChunk,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayout,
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
import { replacesWholeShot } from "./replacesWholeShot";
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
    context.modelDigests,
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
    const placed: boolean = design.grounded || design.place?.ground === true;
    // The place carries the population only where no surface of the world reaches it.
    const grounds: readonly (readonly IAutoMovieWorldSurface[])[] = [
      design.grounded ? context.world?.surfaces ?? [] : [],
      placed ? context.place?.surfaces ?? [] : [],
    ].filter(({ length }): boolean => length > 0);
    let read = (slot: number): IAutoMovieVector3 => place(slot);
    let ground: IAutoMovieWorldSurface[] = [];
    if (grounds.length > 0) {
      // Surface selection needs all XZ extrema before any member is lifted.
      const positions: IAutoMovieVector3[] = new Array(design.count);
      const min: IAutoMovieVector3 = { x: Infinity, y: 0, z: Infinity };
      const max: IAutoMovieVector3 = { x: -Infinity, y: 0, z: -Infinity };
      function cover(point: IAutoMovieVector3): void {
        min.x = Math.min(min.x, point.x);
        max.x = Math.max(max.x, point.x);
        min.z = Math.min(min.z, point.z);
        max.z = Math.max(max.z, point.z);
      }
      for (let slot: number = 0; slot < design.count; ++slot) {
        const point: IAutoMovieVector3 = place(slot);
        positions[slot] = point;
        cover(point);
      }
      footprints ??= new Map();
      const distinct = footprints;
      const { anchor } = placement;
      /** Surfaces of a source that reach the anchor or the box covered so far. */
      function reached(surfaces: readonly IAutoMovieWorldSurface[]): IAutoMovieWorldSurface[] {
        return surfaces.filter(({ polygon }): boolean => {
          let touches = distinct.get(polygon);
          if (touches === undefined) {
            touches = prepareFootprintReach(polygon);
            distinct.set(polygon, touches);
          }
          return touches(min, max) || touches(anchor, anchor);
        });
      }
      // The first source that the resting members reach is theirs. A cue only adds
      // surfaces of it, or chooses the source when they reach none.
      function reachFirst(
        sources: readonly (readonly IAutoMovieWorldSurface[])[],
      ): readonly (readonly IAutoMovieWorldSurface[])[] {
        for (const surfaces of sources) {
          ground = reached(surfaces);
          if (ground.length > 0) return [surfaces];
        }
        return sources;
      }
      const source = reachFirst(grounds);
      const targets: Set<IAutoMoviePopulationLayout> = new Set();
      for (const { formation, layout } of context.motions ?? [])
        if (formation === design.id && layout !== undefined) targets.add(layout);
      if (targets.size > 0) {
        // A blend stays in the box about its two ends, so the ends decide the surfaces.
        for (const layout of targets)
          for (let slot: number = 0; slot < design.count; ++slot)
            cover(place(slot, { layout, progress: 1 }));
        reachFirst(source);
      }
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
    const heroes: IAutoMovieCompiledFormationHero[] = [];
    const { chunks, summary } = summarizeCompiledSlotChunks(
      design.count,
      AutoMovieGeometryPopulationChunkSize,
      (slot): IAutoMovieVector3 => {
        const point: IAutoMovieVector3 = read(slot);
        const hero = ordered[heroes.length];
        const normal: IAutoMovieVector3 | null = terrain(point, hero?.slot === slot);
        if (hero?.slot === slot && transform !== undefined) {
          const { rotation, scale3 } = transform(
            slot, normal, statedPopulationMember(placement, slot),
          );
          heroes.push({
            slot,
            actor: hero.actor,
            transform: AutoMovieGeometryTransform.of(point, rotation, { ...scale3 }),
            ...(hero.from !== undefined && { from: hero.from }),
            ...(hero.to !== undefined && { to: hero.to }),
          });
        }
        return point;
      },
    );
    const ranges: IAutoMoviePopulationChunk[] = chunks.map((chunk) => ({
      ...chunk,
      anonymousCount: chunk.count,
    }));
    const permanent = heroes.filter(replacesWholeShot);
    for (const { slot } of permanent)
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
      anonymousCount: design.count - permanent.length,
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
