import {
  IAutoMovieMesh,
  IAutoMovieRenderModelCost,
  type AutoMovieRenderMetric,
  type IAutoMovieAffordance,
  type IAutoMovieCompiledInstancePrototype,
  type IAutoMovieCompiledInstanceSet,
  type IAutoMovieFilmShading,
  type IAutoMovieFluidBudget,
  type IAutoMovieFluidGrid,
  type IAutoMovieMaterial,
  type IAutoMovieMeasureRenderInventory,
  type IAutoMovieMeasureRenderPopulation,
  type IAutoMovieMeasureRenderSimulation,
  type IAutoMovieModel,
  type IAutoMoviePlantingBudget,
  type IAutoMovieRealizeGeometry,
  type IAutoMovieRenderAnalysisGap,
  type IAutoMovieRenderInventory,
  type IAutoMovieRenderOwnerCost,
  type IAutoMovieRenderPrototypeCost,
  type IAutoMovieRenderSubject,
  type IAutoMovieRenderTargetSettings,
  type IAutoMovieRenderTotals,
  type IAutoMovieRenderWaterBody,
  type IAutoMovieSceneNode,
  type IAutoMovieSemanticMask,
  type IAutoMovieSemanticMaskEntry,
  type IAutoMovieSoftBodyBudget,
  type IAutoMovieSpace,
  type IAutoMovieSurfaceGraphicLayer,
  type IAutoMovieSurfaceGraphicLayerFeed,
  type IAutoMovieSurfaceGraphicTrack,
  type IAutoMovieTessellation,
} from "@automovie/interface";

import { AutoMovieEngineFluid } from "../fluid/AutoMovieEngineFluid";
import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEnginePlanting } from "../soft/AutoMovieEnginePlanting";
import { AutoMovieEngineSoftBody } from "../soft/AutoMovieEngineSoftBody";
import { AutoMovieEngineFlowBytes } from "./AutoMovieEngineFlowBytes";
import { AutoMovieEngineIndexBytes } from "./AutoMovieEngineIndexBytes";
import { AutoMovieEngineNormalBytes } from "./AutoMovieEngineNormalBytes";
import { AutoMovieEnginePositionBytes } from "./AutoMovieEnginePositionBytes";
import { AutoMovieEngineRenderMaterial } from "./AutoMovieEngineRenderMaterial";
import type { AutoMovieEngineRenderMeasureTypes } from "./AutoMovieEngineRenderMeasureTypes";
import { AutoMovieEngineRenderSemanticMask } from "./AutoMovieEngineRenderSemanticMask";
import { AutoMovieEngineRenderTarget } from "./AutoMovieEngineRenderTarget";
import { AutoMovieEngineRenderTexture } from "./AutoMovieEngineRenderTexture";
import { AutoMovieEngineSkinBytes } from "./AutoMovieEngineSkinBytes";
import { AutoMovieEngineUvBytes } from "./AutoMovieEngineUvBytes";
import { measureFilmResponseTargets } from "./internal/measureFilmResponseTargets";
import { measureRenderGeometryBytes } from "./internal/measureRenderGeometryBytes";
import { measureRenderPasses } from "./internal/measureRenderPasses";
import { measureRenderTextures } from "./internal/measureRenderTextures";

/** Public operations for Auto Movie Engine Render Measure. */
export namespace AutoMovieEngineRenderMeasure {
  /**
   * Exact geometry cost of one model, memoized by model id.
   *
   * Primitives are measured by tessellating them with the engine's own
   * tessellator rather than by a table of formulas: a table would be a second
   * source of truth for how many triangles a sphere has, and the day the
   * tessellator's ring count changes, the budget would still be checking the
   * old number. Bicubic recipes use the same retained finite engine geometry as
   * display; geometryRealization records their incomplete processing
   * independently of cost.
   */
  export function measure(
    model: IAutoMovieModel,
    cache: Map<string, IAutoMovieRenderModelCost>,
    tier?: "hero" | "near" | "far",
  ): IAutoMovieRenderModelCost {
    const cached: IAutoMovieRenderModelCost | undefined = cache.get(model.id);
    if (cached !== undefined) {
      // A model cited by several level-of-detail tiers, or by both a tier and a
      // plain scene node, has no single tier to report.
      if (cached.tier !== (tier ?? null)) cached.tier = null;
      return cached;
    }
    let vertices: number = 0;
    let triangles: number = 0;
    let geometryBytes: number = 0;
    let recipeComplete: boolean = true,
      hasRecipe: boolean = false;
    const recipeDiagnostics: string[] = [];
    const materials: Set<string> = new Set<string>();
    for (const part of model.parts) {
      if (part.material !== null) materials.add(part.material);
      const realized: IAutoMovieRealizeGeometry.IResult =
        AutoMovieEngineGeometry.realizeGeometry(part.geometry);
      if (part.geometry.type === "bicubic-atlas") {
        hasRecipe = true;
        recipeComplete &&= realized.complete;
        for (const message of realized.diagnostics)
          recipeDiagnostics.push(`${part.id}: ${message}`);
      }
      const mesh: IAutoMovieMesh = realized.mesh;
      const count: number = mesh.positions.length / 3;
      vertices += count;
      triangles += mesh.indices === null ? count / 3 : mesh.indices.length / 3;
      geometryBytes +=
        count *
          (AutoMovieEnginePositionBytes +
            (mesh.normals === null ? 0 : AutoMovieEngineNormalBytes) +
            (mesh.uvs === null ? 0 : AutoMovieEngineUvBytes) +
            (mesh.colors === undefined ? 0 : 3 * Float32Array.BYTES_PER_ELEMENT) +
            (mesh.reliefWeights === undefined
              ? 0
              : Float32Array.BYTES_PER_ELEMENT) +
            (mesh.skin === null ? 0 : AutoMovieEngineSkinBytes)) +
        (mesh.indices === null ? 0 : mesh.indices.length) * AutoMovieEngineIndexBytes;
    }
    const cost: IAutoMovieRenderModelCost = {
      model: model.id,
      tier: tier ?? null,
      parts: model.parts.length,
      vertices,
      triangles,
      materials: [...materials].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
      geometryBytes,
      ...(hasRecipe
        ? {
            geometryRealization: {
              complete: recipeComplete,
              diagnostics: recipeDiagnostics,
            },
          }
        : {}),
    };
    cache.set(model.id, cost);
    return cost;
  }

  /**
   * Measure what one frame of a subject commits the renderer to.
   *
   * Everything here is exact or an explicit upper bound, and the difference is
   * stated per metric rather than left to a reader:
   *
   * - Counts of nodes, lights, slots, chunks and materials are exact;
   * - Texture allocations use the conservative union of sampler, environment and
   *   shadow consumers. Uncertified identities/profiles or unsafe counts remain
   *   null rather than an invented exact native allocation population;
   * - Triangles, vertices and draw calls for instanced sets are UPPER BOUNDS,
   *   taken over the most expensive level of detail and the most expensive
   *   prototype a slot could select, because level-of-detail selection and
   *   frustum culling are camera facts and a budget must hold for every
   *   camera;
   * - Texture bytes are conservative uncompressed-storage estimates from decoded
   *   facts and required target profiles. Unresolved dimensions, representation
   *   or residency facts remain null rather than invented storage.
   *
   * The upper-bound direction is the only safe one. A budget checked against an
   * average would pass a production that stutters whenever the camera turns
   * toward the crowd, which is exactly the frame anyone would have wanted the
   * budget to catch.
   *
   * Simulated drawables — cloth panels, planting clusters and water surfaces —
   * are measured beside the staged ones. They are held by no scene node, so
   * leaving them out was never "not yet supported": it was a triangle count for
   * a room the curtain, the fern bed and the pond are missing from, checked
   * against a budget and reported as cleared. Their cost comes from the domain
   * record alone and no solve has to run, which is what lets a production be
   * refused before the first step is integrated.
   *
   * Owners are the semantic ids of the mask, so a cost in the report and a
   * colour in the mask name the same thing. Shared resources that draw no
   * pixels of their own carry a `material:`, `texture:` or `light:` identity
   * instead.
   *
   * A row that is one further whole-frame pass over geometry the other rows
   * already counted, such as a shadow view's depth pass or the outline guide
   * pass, is marked `pass` rather than `own`. The pass belongs in the
   * conservative one-frame peak and its own identity is worth keeping, but its
   * cost is the sum of every drawable that preceded it rather than the owner's
   * own complexity, so the report keeps its attribution without ranking it as
   * an editable owner.
   */
  export function measureAutoMovieRenderInventory(
    props: IAutoMovieMeasureRenderInventory.IProps,
  ): IAutoMovieRenderInventory {
    const {
      subject,
      mask,
    }: {
      subject: IAutoMovieRenderSubject;
      mask: IAutoMovieSemanticMask;
      settings?: IAutoMovieRenderTargetSettings;
    } = props;
    const nodeIndex: Map<string, IAutoMovieSemanticMaskEntry> =
      AutoMovieEngineRenderSemanticMask.autoMovieSemanticMaskNodeIndex(mask);
    const byId: Map<string, IAutoMovieModel> = new Map(
      subject.models.map(
        (model: IAutoMovieModel): [string, IAutoMovieModel] => [model.id, model],
      ),
    );
    function model(id: string, cited: string): IAutoMovieModel {
      const found: IAutoMovieModel | undefined = byId.get(id);
      if (found === undefined)
        throw new Error(
          `render inventory cannot measure ${cited}: model "${id}" is absent from the subject's models`,
        );
      return found;
    }

    const costs: Map<string, IAutoMovieRenderModelCost> = new Map<
      string,
      IAutoMovieRenderModelCost
    >();
    const owners: IAutoMovieRenderOwnerCost[] = [];
    const gaps: IAutoMovieRenderAnalysisGap[] = [];
    const drawnModels: Set<string> = new Set<string>();
    const flattenedModels: Set<string> = new Set<string>();
    function add(
      owner: string,
      source: string,
      metric: AutoMovieRenderMetric,
      cost: number,
      // A row is the owner's own cost unless the caller says it is one further
      // pass over what the rows before it already counted. Only the frame passes
      // below say otherwise, and the report ranks the two differently.
      kind: NonNullable<IAutoMovieRenderOwnerCost["kind"]> = "own",
    ): void {
      owners.push({ owner, source, metric, cost, kind });
    }

    // Every material the subject declares, drawn or not. A simulated drawable
    // names a material the way a model part does, and that name has to resolve
    // somewhere before its textures can be counted; resolving it against the
    // DRAWN models only would refuse a curtain fabric declared on a model this
    // shot does not stage.
    const materials: Map<string, IAutoMovieMaterial> = new Map<
      string,
      IAutoMovieMaterial
    >();
    let defaultMaterials: number = 0;
    /*
     * Count the material one simulated drawable binds.
     *
     * A named material is the same object a model part would bind, so it joins
     * the shared table and its textures are counted once however many drawables
     * name it. An unnamed one is a material the renderer creates for that
     * drawable alone, so it is counted once per drawable and binds no texture:
     * that is what the viewer actually builds, and reporting nothing for it would
     * put the compiled bound below what a live scene submits.
     */
    function cite(
      material: string | null,
      owner: string,
      source: string,
      cited: string,
    ): void {
      if (material === null) {
        ++defaultMaterials;
        add(`material:${owner}/default`, source, "materials", 1);
        return;
      }
      let found: IAutoMovieMaterial | undefined = materials.get(material);
      if (found === undefined) {
        try {
          found = AutoMovieEngineRenderMaterial.resolveMaterial({
            models: subject.models,
            material,
          });
        } catch (error) {
          throw new Error(
            `render inventory cannot measure ${cited}: ${(error as Error).message}`,
          );
        }
        materials.set(material, found);
      }
    }

    const population: IMeasureRenderInventoryPopulation = measureRenderPopulation(
      {
        subject,
        nodeIndex,
        model,
        costs,
        drawnModels,
        flattenedModels,
        add,
      },
    );
    const {
      space,
      groundBytes,
      instanceChunks,
    }: {
      triangles: number;
      vertices: number;
      drawCalls: number;
      space: IAutoMovieSpace | null;
      groundBytes: number;
      instanceSlots: number;
      instanceChunks: number;
      simulatedNodes: number;
    } = population;
    const simulation: IMeasureRenderInventorySimulation = measureRenderSimulation(
      {
        ...population,
        subject,
        gaps,
        add,
        cite,
      },
    );
    let {
      triangles,
      drawCalls,
    }: {
      triangles: number;
      vertices: number;
      drawCalls: number;
      instanceSlots: number;
      simulatedNodes: number;
      simulatedBytes: number;
      fluidCells: number;
      fluidParticles: number;
      unmeasured: string[];
      unsolved: IAutoMovieRenderWaterBody[];
    } = simulation;
    const {
      vertices,
      instanceSlots,
      simulatedNodes,
      simulatedBytes,
      fluidCells,
      fluidParticles,
      unmeasured,
      unsolved,
    }: {
      triangles: number;
      vertices: number;
      drawCalls: number;
      instanceSlots: number;
      simulatedNodes: number;
      simulatedBytes: number;
      fluidCells: number;
      fluidParticles: number;
      unmeasured: string[];
      unsolved: IAutoMovieRenderWaterBody[];
    } = simulation;

    // --- materials and textures ----------------------------------------------
    const {
      casters,
      textures,
      textureBytes,
      textureAllocations,
    }: measureRenderTextures.IResult = measureRenderTextures({
      subject,
      ...(props.settings === undefined ? {} : { settings: props.settings }),
      byId,
      drawnModels,
      materials,
      defaultMaterials,
      add,
      gaps,
    });

    // --- geometry memory ------------------------------------------------------
    const geometryBytes: number = measureRenderGeometryBytes({
      base: groundBytes + simulatedBytes,
      byId,
      drawnModels,
      flattenedModels,
      costs,
      add,
    });

    // --- film stage targets and passes, over the opaque frame -----------------
    const film: AutoMovieEngineRenderMeasureTypes.IFilmStageResult =
      measureAutoMovieRenderFilmStage({
        subject,
        ...(props.settings === undefined ? {} : { settings: props.settings }),
        drawCalls,
        triangles,
        casters,
        add,
        gaps,
      });

    // --- lights, shadow maps, outline, feeds and background -------------------
    const passes: measureRenderPasses.IResult = measureRenderPasses({
      subject,
      casters,
      drawCalls,
      triangles,
      add,
    });
    const { shadowMaps, feeds }: measureRenderPasses.IResult = passes;
    drawCalls = passes.drawCalls;
    triangles = passes.triangles;

    const nodes: number =
      subject.scene.nodes.length + (space === null ? 0 : 1) + simulatedNodes;
    // A cluster whose drawn prototype nobody stated leaves an unknown share of
    // the geometry out, so the totals it belongs to are absent rather than a sum
    // that reads complete while missing a fern bed.
    const partial: boolean = unmeasured.length !== 0;
    const totals: IAutoMovieRenderTotals = {
      triangles:
        partial || film.triangles === null ? null : triangles + film.triangles,
      vertices: partial ? null : vertices,
      drawCalls: film.drawCalls === null ? null : drawCalls + film.drawCalls,
      materials: materials.size + defaultMaterials,
      textures:
        textureAllocations === null || film.targets === null
          ? null
          : textureAllocations + feeds.targets + film.targets,
      textureBytes:
        textureBytes === null || film.bytes === null
          ? null
          : textureBytes + feeds.bytes + film.bytes,
      geometryBytes: partial ? null : geometryBytes,
      lights: subject.scene.lights.length,
      shadowMaps,
      nodes,
      instanceSets: (subject.instanceSets ?? []).length,
      instanceSlots,
      instanceChunks,
      fluidCells: unsolved.length !== 0 ? null : fluidCells,
      fluidParticles: unsolved.length !== 0 ? null : fluidParticles,
    };
    return {
      version: 1,
      models: [...costs.values()].sort(
        (
          left: IAutoMovieRenderModelCost,
          right: IAutoMovieRenderModelCost,
        ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.model, right.model),
      ),
      textures,
      instanceSets: (subject.instanceSets ?? [])
        .map(
          (
            instanceSet: IAutoMovieCompiledInstanceSet,
          ): {
            instanceSet: string;
            slots: number;
            chunks: number;
            prototypes: number;
            drawCallUpperBound: number;
          } => ({
            instanceSet: instanceSet.id,
            slots: instanceSet.count,
            chunks: instanceSet.chunks.length,
            prototypes: (instanceSet.prototypes ?? [null]).length,
            drawCallUpperBound: owners
              .filter(
                (entry: IAutoMovieRenderOwnerCost): boolean =>
                  entry.owner === `instance-set:${instanceSet.id}` &&
                  entry.metric === "drawCalls",
              )
              .reduce(
                (sum: number, entry: IAutoMovieRenderOwnerCost): number =>
                  sum + entry.cost,
                0,
              ),
          }),
        )
        .sort(
          (
            left: {
              instanceSet: string;
              slots: number;
              chunks: number;
              prototypes: number;
              drawCallUpperBound: number;
            },
            right: {
              instanceSet: string;
              slots: number;
              chunks: number;
              prototypes: number;
              drawCallUpperBound: number;
            },
          ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.instanceSet, right.instanceSet),
        ),
      totals,
      owners: owners.sort(
        (
          left: IAutoMovieRenderOwnerCost,
          right: IAutoMovieRenderOwnerCost,
        ): number =>
          AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.owner, right.owner) ||
          AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.metric, right.metric),
      ),
      gaps,
    };
  }

  /**
   * Account for staged and compact populations before simulation and frame
   * passes.
   */
  export function measureRenderPopulation(
    props: IAutoMovieMeasureRenderPopulation.IProps,
  ): IAutoMovieMeasureRenderPopulation.IResult {
    const {
      subject,
      nodeIndex,
      model,
      costs,
      drawnModels,
      flattenedModels,
      add,
    }: {
      subject: IAutoMovieRenderSubject;
      nodeIndex: Map<string, IAutoMovieSemanticMaskEntry>;
      model: (id: string, cited: string) => IAutoMovieModel;
      costs: Map<string, IAutoMovieRenderModelCost>;
      drawnModels: Set<string>;
      flattenedModels: Set<string>;
      add: (
        owner: string,
        source: string,
        metric: AutoMovieRenderMetric,
        cost: number,
        kind?: NonNullable<IAutoMovieRenderOwnerCost["kind"]>,
      ) => void;
    } = props;
    // --- ordinary scene nodes -------------------------------------------------
    let triangles: number = 0;
    let vertices: number = 0;
    let drawCalls: number = 0;
    for (const node of subject.scene.nodes) {
      const cost: IAutoMovieRenderModelCost = measure(
        model(node.model, `scene node "${node.id}"`),
        costs,
      );
      drawnModels.add(cost.model);
      triangles += cost.triangles;
      vertices += cost.vertices;
      drawCalls += cost.parts;
      const entry: IAutoMovieSemanticMaskEntry | undefined = nodeIndex.get(
        node.id,
      );
      const owner: string = entry === undefined ? `node:${node.id}` : entry.id;
      // A staged prop is edited in the scene; a lowered building element is
      // edited in the building that produced it. Keying off the entry's KIND and
      // not merely its presence is what keeps a prop from being reported at a
      // building path nobody can open.
      const source: string =
        entry?.kind === "element"
          ? `builtEnvironments[].elements["${node.id}"]`
          : `scene.nodes["${node.id}"]`;
      add(owner, source, "triangles", cost.triangles);
      add(owner, source, "vertices", cost.vertices);
      add(owner, source, "drawCalls", cost.parts);
      add(owner, source, "nodes", 1);
    }

    // --- the standable ground -------------------------------------------------
    const space: IAutoMovieSpace | null = subject.scene.space ?? null;
    let groundBytes: number = 0;
    if (space !== null) {
      // Measured through the SAME tessellator the viewer draws the ground with,
      // so the ground is counted exactly rather than left out. Leaving it out was
      // the tempting shortcut and the wrong one: a triangle budget that quietly
      // excludes the floor is a budget that clears a scene it never measured.
      // A footprint enclosing no area tessellates to nothing and the viewer draws
      // no mesh for it, so it costs nothing here either.
      const owner: string = `node:${space.id}`;
      let groundTriangles: number = 0;
      let groundVertices: number = 0;
      let groundDraws: number = 0;
      for (const surface of space.surfaces) {
        const mesh: IAutoMovieTessellation | null = AutoMovieEngineGeometry.tessellateSurface(
          surface,
        );
        if (mesh === null) continue;
        ++groundDraws;
        groundTriangles += mesh.indices.length / 3;
        groundVertices += mesh.positions.length / 3;
        groundBytes +=
          (mesh.positions.length / 3) *
            (AutoMovieEnginePositionBytes + AutoMovieEngineNormalBytes) +
          mesh.indices.length * AutoMovieEngineIndexBytes;
      }
      triangles += groundTriangles;
      vertices += groundVertices;
      drawCalls += groundDraws;
      add(owner, "scene.space.surfaces", "triangles", groundTriangles);
      add(owner, "scene.space.surfaces", "vertices", groundVertices);
      add(owner, "scene.space.surfaces", "drawCalls", groundDraws);
      add(owner, "scene.space.surfaces", "geometryBytes", groundBytes);
      add(owner, "scene.space.surfaces", "nodes", 1);
    }

    // --- instanced sets -------------------------------------------------------
    let instanceSlots: number = 0;
    let instanceChunks: number = 0;
    for (const instanceSet of subject.instanceSets ?? []) {
      const prototypes: IAutoMovieCompiledInstancePrototype[] =
        instanceSet.prototypes ?? [
          {
            id: "default",
            model: instanceSet.model,
            weight: 1,
            lod: instanceSet.lod,
            projectionRadius: instanceSet.projectionRadius,
          },
        ];
      let worstTriangles: number = 0;
      let worstVertices: number = 0;
      let partsPerChunk: number = 0;
      for (const prototype of prototypes) {
        if (prototype.lod.length === 0)
          throw new Error(
            `render inventory cannot measure instance set "${instanceSet.id}": prototype "${prototype.id}" declares no level of detail`,
          );
        let prototypeParts: number = 0;
        for (const lod of prototype.lod) {
          const cost: IAutoMovieRenderModelCost = measure(
            model(
              lod.runtimeModel,
              `instance set "${instanceSet.id}" prototype "${prototype.id}" LOD "${lod.tier}"`,
            ),
            costs,
            lod.tier,
          );
          drawnModels.add(cost.model);
          flattenedModels.add(cost.model);
          worstTriangles = Math.max(worstTriangles, cost.triangles);
          worstVertices = Math.max(worstVertices, cost.vertices);
          prototypeParts = Math.max(prototypeParts, cost.parts);
        }
        partsPerChunk += prototypeParts;
      }
      const owner: string = `instance-set:${instanceSet.id}`;
      const source: string = `world.instanceSets["${instanceSet.id}"]`;
      const setDraws: number = instanceSet.chunks.length * partsPerChunk;
      instanceSlots += instanceSet.count;
      instanceChunks += instanceSet.chunks.length;
      triangles += instanceSet.count * worstTriangles;
      vertices += instanceSet.count * worstVertices;
      drawCalls += setDraws;
      add(owner, source, "triangles", instanceSet.count * worstTriangles);
      add(owner, source, "vertices", instanceSet.count * worstVertices);
      add(owner, source, "drawCalls", setDraws);
      add(owner, source, "instanceSlots", instanceSet.count);
      add(owner, source, "instanceChunks", instanceSet.chunks.length);
      add(owner, source, "instanceSets", 1);
    }

    let simulatedNodes: number = 0;

    // --- compact formations --------------------------------------------------
    // Promoted heroes are ordinary scene nodes above. Every other member is one
    // instance in exactly one camera-selected LOD batch, so the most expensive
    // tier times the anonymous population is the safe frame bound. A chunk can
    // select only one tier, which makes its draw bound the largest part count,
    // not the sum of every mutually-exclusive representation.
    for (const formation of subject.formations ?? []) {
      let worstTriangles: number = 0;
      let worstVertices: number = 0;
      let worstParts: number = 0;
      if (formation.lod.length === 0)
        throw new Error(
          `render inventory cannot measure formation "${formation.id}": it declares no level of detail`,
        );
      for (const lod of formation.lod) {
        const cost: IAutoMovieRenderModelCost = measure(
          model(
            lod.runtimeModel,
            `formation "${formation.id}" LOD "${lod.tier}"`,
          ),
          costs,
          lod.tier,
        );
        drawnModels.add(cost.model);
        flattenedModels.add(cost.model);
        worstTriangles = Math.max(worstTriangles, cost.triangles);
        worstVertices = Math.max(worstVertices, cost.vertices);
        worstParts = Math.max(worstParts, cost.parts);
      }
      const owner: string = `formation:${formation.id}`;
      const source: string = `formations["${formation.id}"]`;
      const formationTriangles: number =
        formation.anonymousCount * worstTriangles;
      const formationVertices: number = formation.anonymousCount * worstVertices;
      const formationDraws: number = formation.chunks.length * worstParts;
      triangles += formationTriangles;
      vertices += formationVertices;
      drawCalls += formationDraws;
      instanceSlots += formation.anonymousCount;
      instanceChunks += formation.chunks.length;
      add(owner, source, "triangles", formationTriangles);
      add(owner, source, "vertices", formationVertices);
      add(owner, source, "drawCalls", formationDraws);
      add(owner, source, "instanceSlots", formation.anonymousCount);
      add(owner, source, "instanceChunks", formation.chunks.length);
      add(owner, source, "nodes", 1);
      ++simulatedNodes;
    }

    return {
      triangles,
      vertices,
      drawCalls,
      space,
      groundBytes,
      instanceSlots,
      instanceChunks,
      simulatedNodes,
    };
  }

  /**
   * Extend prior counts with simulated drawable costs and explicit missing
   * inputs.
   */
  export function measureRenderSimulation(
    props: IAutoMovieMeasureRenderSimulation.IProps,
  ): IAutoMovieMeasureRenderSimulation.IResult {
    const {
      subject,
      gaps,
      add,
      cite,
    }: {
      subject: IAutoMovieRenderSubject;
      triangles: number;
      vertices: number;
      drawCalls: number;
      instanceSlots: number;
      simulatedNodes: number;
      gaps: IAutoMovieRenderAnalysisGap[];
      add: (
        owner: string,
        source: string,
        metric: AutoMovieRenderMetric,
        cost: number,
        kind?: NonNullable<IAutoMovieRenderOwnerCost["kind"]>,
      ) => void;
      cite: (
        material: string | null,
        owner: string,
        source: string,
        cited: string,
      ) => void;
    } = props;
    let {
      triangles,
      vertices,
      drawCalls,
      instanceSlots,
      simulatedNodes,
    }: {
      subject: IAutoMovieRenderSubject;
      triangles: number;
      vertices: number;
      drawCalls: number;
      instanceSlots: number;
      simulatedNodes: number;
      gaps: IAutoMovieRenderAnalysisGap[];
      add: (
        owner: string,
        source: string,
        metric: AutoMovieRenderMetric,
        cost: number,
        kind?: NonNullable<IAutoMovieRenderOwnerCost["kind"]>,
      ) => void;
      cite: (
        material: string | null,
        owner: string,
        source: string,
        cited: string,
      ) => void;
    } = props;
    let simulatedBytes: number = 0;
    // --- bounded billboard effects ------------------------------------------
    // The viewer uploads one four-vertex plane and instances it up to the
    // builder-owned cap. Time sampling may draw fewer (including zero), but a
    // preflight bound must hold at the cue's peak rather than at frame zero.
    for (const effect of subject.effects ?? []) {
      const cap: number = effect.recipe.budget.maxParticles;
      if (cap <= 0)
        throw new Error(
          `render inventory cannot measure effect "${effect.id}": maxParticles must be a positive safe integer, but was ${cap}`,
        );
      const owner: string = `effect:${effect.id}`;
      const source: string = `effects["${effect.id}"]`;
      const effectTriangles: number = cap * 2;
      const effectVertices: number = cap * 4;
      const effectDraws: number = 1;
      triangles += effectTriangles;
      vertices += effectVertices;
      drawCalls += effectDraws;
      instanceSlots += cap;
      simulatedBytes +=
        4 *
          (AutoMovieEnginePositionBytes +
            AutoMovieEngineNormalBytes +
            AutoMovieEngineUvBytes) +
        6 * AutoMovieEngineIndexBytes;
      ++simulatedNodes;
      add(owner, source, "triangles", effectTriangles);
      add(owner, source, "vertices", effectVertices);
      add(owner, source, "drawCalls", effectDraws);
      add(owner, source, "instanceSlots", cap);
      add(owner, source, "nodes", 1);
      cite(null, owner, source, `effect "${effect.id}"`);
    }

    // --- simulated drawables --------------------------------------------------
    // Cloth, planting and water are drawn by the same renderer as everything
    // above and are held by no scene node, so a subject that measured only nodes,
    // ground and instance sets would report a triangle count for a room the
    // curtain, the fern bed and the pond are missing from. Every count here is
    // derived from the domain record alone: no solve has to run, which is the
    // whole point of refusing a production before the first step is integrated.
    let fluidCells: number = 0;
    let fluidParticles: number = 0;
    const unmeasured: string[] = [];

    for (const panel of subject.softBodies ?? []) {
      const owner: string = `soft-body:${panel.domain.id}`;
      const source: string = `softBodies["${panel.domain.id}"]`;
      // One vertex per particle and two triangles per lattice quad, read from the
      // domain's own budget rather than recomputed: a second copy of that
      // arithmetic here would keep answering with the old shape the day the panel
      // geometry changes. A lattice one particle wide holds no quad, so it is a
      // cord, it draws nothing, and the viewer hides it rather than submitting a
      // degenerate mesh.
      const cost: IAutoMovieSoftBodyBudget = AutoMovieEngineSoftBody.softBodyBudget(
        panel.domain,
      );
      const panelVertices: number = cost.particles;
      const panelTriangles: number = cost.triangles;
      const panelDraws: 1 | 0 = panelTriangles === 0 ? 0 : 1;
      const panelBytes: number =
        panelVertices *
          (AutoMovieEnginePositionBytes +
            AutoMovieEngineNormalBytes +
            AutoMovieEngineUvBytes) +
        panelTriangles * 3 * AutoMovieEngineIndexBytes;
      triangles += panelTriangles;
      vertices += panelVertices;
      drawCalls += panelDraws;
      simulatedBytes += panelBytes;
      ++simulatedNodes;
      add(owner, source, "triangles", panelTriangles);
      add(owner, source, "vertices", panelVertices);
      add(owner, source, "drawCalls", panelDraws);
      add(owner, source, "geometryBytes", panelBytes);
      add(owner, source, "nodes", 1);
      // A hidden mesh binds no material the renderer ever has to prepare, so a
      // cord costs its buffers and nothing else.
      if (panelDraws !== 0)
        cite(panel.material, owner, source, `soft body "${panel.domain.id}"`);
    }

    for (const planting of subject.plantings ?? []) {
      const owner: string = `planting:${planting.cluster.id}`;
      const source: string = `plantings["${planting.cluster.id}"]`;
      const budget: IAutoMoviePlantingBudget = AutoMovieEnginePlanting.plantingBudget(
        {
          domain: planting.domain,
          cluster: planting.cluster,
        },
      );
      // Two instanced batches, never two draws per member: that is the whole
      // reason a bed of forty ferns is affordable. A batch with no instance is
      // never built, or is hidden, so it submits nothing and binds nothing.
      //
      // A branch is drawn as whatever solid the renderer sweeps along it, so the
      // per-instance geometry is a renderer fact and not a recipe fact. Stating
      // it is what turns the geometry metrics from unmeasured into measured, and
      // withholding it leaves them unmeasured rather than guessed.
      const batches: IMeasureRenderSimulationBatch[] = [
        {
          part: "branch",
          instances: budget.worstCaseBranchInstances,
          material: planting.branchMaterial,
          cost: statedPrototype(
            planting.branch,
            `planting "${planting.cluster.id}" branch`,
          ),
        },
        {
          part: "leaf",
          instances: budget.worstCaseLeafInstances,
          material: planting.leafMaterial,
          cost: statedPrototype(
            planting.leaf,
            `planting "${planting.cluster.id}" leaf`,
          ),
        },
      ];
      let plantDraws: number = 0;
      let plantSlots: number = 0;
      let plantTriangles: number = 0;
      let plantVertices: number = 0;
      let plantBytes: number = 0;
      let stated: boolean = true;
      for (const batch of batches) {
        if (batch.instances === 0) continue;
        ++plantDraws;
        plantSlots += batch.instances;
        cite(
          batch.material,
          `${owner}/${batch.part}`,
          source,
          `planting "${planting.cluster.id}" ${batch.part}`,
        );
        if (batch.cost === null) {
          stated = false;
          continue;
        }
        plantTriangles += batch.instances * batch.cost.triangles;
        plantVertices += batch.instances * batch.cost.vertices;
        // The prototype buffers are uploaded once and reused by every instance,
        // which is exactly what makes instancing cheaper than duplication; the
        // per-instance matrices are the caller's stream and are not geometry.
        plantBytes += prototypeBytes(batch.cost);
      }
      drawCalls += plantDraws;
      instanceSlots += plantSlots;
      ++simulatedNodes;
      add(owner, source, "drawCalls", plantDraws);
      add(owner, source, "instanceSlots", plantSlots);
      add(owner, source, "nodes", 1);
      if (!stated) {
        unmeasured.push(planting.cluster.id);
        continue;
      }
      triangles += plantTriangles;
      vertices += plantVertices;
      simulatedBytes += plantBytes;
      add(owner, source, "triangles", plantTriangles);
      add(owner, source, "vertices", plantVertices);
      add(owner, source, "geometryBytes", plantBytes);
    }
    if (unmeasured.length !== 0)
      for (const metric of ["triangles", "vertices", "geometryBytes"] as const)
        gaps.push({
          metric,
          status: "not-run",
          reason: `${unmeasured.length} planting cluster(s) state no drawn prototype cost, starting with "${[...unmeasured].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds)[0]!}"`,
          remedy:
            "pass each planting cluster's branch and leaf prototype vertex and triangle counts, as the renderer builds them, in the subject's plantings list",
        });

    // --- water ----------------------------------------------------------------
    const bodies: readonly IAutoMovieRenderWaterBody[] =
      subject.waterBodies ?? [];
    const unsolved: IAutoMovieRenderWaterBody[] = bodies.filter(
      (body: IAutoMovieRenderWaterBody): boolean =>
        body.domain === null && body.cells === null,
    );
    if (unsolved.length !== 0)
      for (const metric of ["fluidCells", "fluidParticles"] as const)
        gaps.push({
          metric,
          status: "unsupported",
          reason: `${unsolved.length} declared water body/bodies carry no solver-proved cost, so this metric has no analysis behind it`,
          remedy:
            "bind each water body to its shallow-water domain, or supply its solver-derived cell and particle cost, or remove the declared water bodies",
        });
    for (const body of bodies) {
      const owner: string = `water-body:${body.id}`;
      const source: string = `waterBodies["${body.id}"]`;
      if (body.domain === null) {
        if (body.cells === null) continue;
        fluidCells += body.cells;
        fluidParticles += body.particles ?? 0;
        add(owner, source, "fluidCells", body.cells);
        add(owner, source, "fluidParticles", body.particles ?? 0);
        continue;
      }
      // A bound domain states its own cost exactly, so nothing is copied by hand
      // and nothing can drift from the record it describes.
      const budget: IAutoMovieFluidBudget =
        AutoMovieEngineFluid.fluidDomainBudget(body.domain);
      fluidCells += budget.cells;
      fluidParticles += budget.sprayParticleCap;
      add(owner, source, "fluidCells", budget.cells);
      add(owner, source, "fluidParticles", budget.sprayParticleCap);
      // One vertex per cell, at the cell centre, and two triangles per quad whose
      // four corner cells are all wet. Dry and solid cells only ever drop quads,
      // so the full lattice is the upper bound a budget has to hold against.
      const { columns, rows }: IAutoMovieFluidGrid = body.domain.grid;
      const waterVertices: number = columns * rows;
      const waterTriangles: number = 2 * quads(columns) * quads(rows);
      const waterDraws: 1 | 0 = waterTriangles === 0 ? 0 : 1;
      const waterBytes: number =
        waterVertices *
          (AutoMovieEnginePositionBytes +
            AutoMovieEngineNormalBytes +
            AutoMovieEngineUvBytes +
            AutoMovieEngineFlowBytes) +
        waterTriangles * 3 * AutoMovieEngineIndexBytes;
      triangles += waterTriangles;
      vertices += waterVertices;
      drawCalls += waterDraws;
      simulatedBytes += waterBytes;
      ++simulatedNodes;
      add(owner, source, "triangles", waterTriangles);
      add(owner, source, "vertices", waterVertices);
      add(owner, source, "drawCalls", waterDraws);
      add(owner, source, "geometryBytes", waterBytes);
      add(owner, source, "nodes", 1);
      if (waterDraws !== 0)
        cite(body.material, owner, source, `water body "${body.id}"`);
    }

    return {
      triangles,
      vertices,
      drawCalls,
      instanceSlots,
      simulatedNodes,
      simulatedBytes,
      fluidCells,
      fluidParticles,
      unmeasured,
      unsolved,
    };
  }

  /**
   * Measure the render targets and passes a subject's surface-graphic feed
   * layers commit the renderer to, as `prepareSurfaceGraphics` builds them.
   *
   * Every feed layer of every key owns one render target for the whole shot,
   * `pixels` high and {@link surfaceFeedWidth} wide, the rule `render` allocates
   * by, so each is one texture allocation of {@link FEED_BYTES_PER_PIXEL} bytes
   * per pixel. A shown feed redraws the scene once into its target, so a frame
   * can add as many scene passes as the feed layers shown at once: one key per
   * track is in force, so the bound is the largest feed count of any key,
   * summed over the tracks.
   *
   * A directly rendered film, `subject.film`, draws each feed through its
   * optics on a film response stage of the feed's own, so every feed layer also
   * holds that stage's targets at its raster,
   * {@link measureFilmResponseTargets}, and, when the scene carries a medium,
   * the stage's half-float march target.
   *
   * The face size is the `surface` affordance the track names on the model its
   * node stages; it throws, naming the track, when that cannot be resolved.
   *
   * @param subject The subject whose surface graphics are measured.
   * @returns One row per track with feeds, in track order, and the totals.
   */
  export function measureAutoMovieRenderFeeds(
    subject: IAutoMovieRenderSubject,
  ): AutoMovieEngineRenderMeasureTypes.IFeedResult {
    const nodes: Map<string, IAutoMovieSceneNode> = new Map(
      subject.scene.nodes.map(
        (node: IAutoMovieSceneNode): [string, IAutoMovieSceneNode] => [
          node.id,
          node,
        ],
      ),
    );
    const models: Map<string, IAutoMovieModel> = new Map(
      subject.models.map(
        (model: IAutoMovieModel): [string, IAutoMovieModel] => [model.id, model],
      ),
    );
    const tracks: AutoMovieEngineRenderMeasureTypes.IFeedTrack[] = [];
    for (const track of subject.surfaceGraphics ?? []) {
      const feeds: IAutoMovieSurfaceGraphicLayerFeed[][] = track.keys.map(
        (
          key: IAutoMovieSurfaceGraphicTrack["keys"][number],
        ): IAutoMovieSurfaceGraphicLayerFeed[] =>
          key.graphic.layers.flatMap(
            (
              layer: IAutoMovieSurfaceGraphicLayer,
            ): IAutoMovieSurfaceGraphicLayerFeed[] =>
              layer.kind === "feed" ? [layer] : [],
          ),
      );
      if (
        feeds.every(
          (layers: IAutoMovieSurfaceGraphicLayerFeed[]): boolean =>
            layers.length === 0,
        )
      )
        continue;

      const owner: string = `surface-graphic:${track.node}/${track.surface}`;
      const model: IAutoMovieModel | undefined = models.get(
        nodes.get(track.node)?.model ?? "",
      );
      const face: IAutoMovieAffordance | undefined = model?.affordances?.find(
        (entry: IAutoMovieAffordance): boolean => entry.id === track.surface,
      );
      const faceWidth: number | undefined = face?.width;
      const faceDepth: number | undefined = face?.depth;
      if (
        faceWidth === undefined ||
        faceDepth === undefined ||
        faceWidth <= 0 ||
        faceDepth <= 0
      )
        throw new Error(
          `render inventory cannot measure ${owner}: its node's model has no sized "${track.surface}" surface`,
        );
      let bytes: number = 0;
      let targets: number = 0;
      for (const layer of feeds.flat()) {
        const width: number = AutoMovieEngineRenderTexture.autoMovieSurfaceFeedWidth(
          layer,
          faceWidth,
          faceDepth,
        );
        bytes += width * layer.pixels * FEED_BYTES_PER_PIXEL;
        targets += 1;
        if (subject.film === undefined) continue;

        // The feed's own response stage, and its march of a scene medium.
        const stage: IMeasureRenderFeedsStage = measureFilmResponseTargets(
          width,
          layer.pixels,
        );
        targets += stage.targets;
        bytes += stage.bytes;
        if ((subject.scene.medium ?? null) !== null) {
          targets += 1;
          bytes += width * layer.pixels * HALF;
        }
      }
      tracks.push({
        owner,
        targets,
        bytes,
        passes: Math.max(
          ...feeds.map(
            (layers: IAutoMovieSurfaceGraphicLayerFeed[]): number =>
              layers.length,
          ),
        ),
      });
    }
    return {
      tracks,
      targets: tracks.reduce(
        (
          sum: number,
          track: AutoMovieEngineRenderMeasureTypes.IFeedTrack,
        ): number => sum + track.targets,
        0,
      ),
      bytes: tracks.reduce(
        (
          sum: number,
          track: AutoMovieEngineRenderMeasureTypes.IFeedTrack,
        ): number => sum + track.bytes,
        0,
      ),
      passes: tracks.reduce(
        (
          sum: number,
          track: AutoMovieEngineRenderMeasureTypes.IFeedTrack,
        ): number => sum + track.passes,
        0,
      ),
    };
  }

  /**
   * Measure what a directly rendered film's stage adds to one frame: the GPU
   * targets render's film response, sample sum, indirect and medium stages
   * allocate at the beauty pass's drawing buffer, `width × pixelRatio` by
   * `height × pixelRatio` pixels (the draw host's is twice the delivered raster
   * on each side), and the further passes they draw.
   *
   * With `subject.film`, and nothing without it, one row pair per stage under a
   * `render-pass:film-*` owner:
   *
   * - Optics (`response`): the targets `measureFilmResponseTargets` counts at the
   *   raster, the linear frame with its depth texture and the glare pyramid and
   *   kernel pairs, made whether or not glare is asked for. Its passes are the
   *   final full-frame quad and, with a glare strength above zero, one quad
   *   into each glare target.
   * - `samples` S: two 32-bit float sum targets. The beauty pass is drawn S times
   *   instead of once, each with its shadow maps, so S − 1 more scene passes,
   *   and one accumulation quad per sample plus the average.
   * - `shading.occlusion`: the normal prepass's half-float target and its depth
   *   texture, and the raw and blurred visibility targets; per beauty sample
   *   one scene pass of the prepass, with its shadow maps, and two quads.
   * - `shading.probes`: the bake's 192 × 32 float target with its depth
   *   renderbuffer and the grid's float texture of nine texels per probe; a
   *   frame that bakes draws twelve scene passes per probe. The layer's share
   *   of the scene is not known here, so each is bounded by the whole scene.
   * - A scene `medium`: the march's half-float target; two quads per sample.
   *
   * A scene pass is the opaque frame plus its shadow maps' depth passes, as the
   * feed passes count it, and a quad is one call of two triangles. Targets and
   * depth textures are runtime texture allocations, a depth renderbuffer adds
   * only bytes, and the passes are `pass` rows. Without `settings` the raster
   * is unknown: both texture totals are null with a `not-run` gap each, and so
   * are the draw and triangle totals when glare is asked for, since its pass
   * count follows from the raster's height.
   *
   * @param props The subject, the settings, the frame's opaque counts and
   *   shadow casters, and the row and gap sinks.
   * @returns What the stage adds to each total, null where it is unknown.
   */
  export function measureAutoMovieRenderFilmStage(
    props: AutoMovieEngineRenderMeasureTypes.IFilmStageProps,
  ): AutoMovieEngineRenderMeasureTypes.IFilmStageResult {
    const film: IAutoMovieRenderSubject["film"] = props.subject.film;
    if (film === undefined)
      return { targets: 0, bytes: 0, drawCalls: 0, triangles: 0 };
    const settings: IAutoMovieRenderTargetSettings | undefined = props.settings;
    // Without target settings the raster is unknown: its sizes read zero, and
    // neither they nor the glare passes they decide are written (`sized`,
    // `counted` below), only reported as gaps.
    const width: number =
      settings === undefined
        ? 0
        : Math.round(settings.width * settings.pixelRatio);
    const height: number =
      settings === undefined
        ? 0
        : Math.round(settings.height * settings.pixelRatio);
    const area: number = width * height;
    const scene: AutoMovieEngineRenderMeasureTypes.IFilmStagePass =
      props.casters.reduce(
        (
          sum: AutoMovieEngineRenderMeasureTypes.IFilmStagePass,
          caster: AutoMovieEngineRenderMeasureTypes.IFilmStageCaster,
        ): AutoMovieEngineRenderMeasureTypes.IFilmStagePass => ({
          draws:
            sum.draws + props.drawCalls * caster.depthFaces + caster.filterDraws,
          triangles:
            sum.triangles +
            props.triangles * caster.depthFaces +
            caster.filterDraws,
        }),
        { draws: props.drawCalls, triangles: props.triangles },
      );
    function passes(
      scenes: number,
      quads: number,
    ): AutoMovieEngineRenderMeasureTypes.IFilmStagePass {
      return {
        draws: scenes * scene.draws + quads,
        triangles: scenes * scene.triangles + 2 * quads,
      };
    }
    const samples: number = film.optics.samples ?? 1;
    const rows: AutoMovieEngineRenderMeasureTypes.IFilmStageRow[] = [];

    // The response stage. Glare draws one quad into each target beyond the
    // linear frame and its depth: a pyramid level or a kernel's blur pass.
    const response: ReturnType<typeof measureFilmResponseTargets> =
      measureFilmResponseTargets(width, height);
    const glare: boolean = (film.optics.glare?.strength ?? 0) > 0;
    rows.push({
      owner: "render-pass:film-response",
      source: "film.optics",
      targets: response.targets,
      bytes: response.bytes,
      passes: passes(0, 1 + (glare ? response.targets - 2 : 0)),
    });
    if (film.optics.samples !== undefined)
      rows.push({
        owner: "render-pass:film-samples",
        source: "film.optics.samples",
        targets: 2,
        bytes: 2 * area * FLOAT,
        passes: passes(samples - 1, samples + 1),
      });
    const shading: IAutoMovieFilmShading | undefined = film.shading;
    if (shading?.occlusion !== undefined)
      rows.push({
        owner: "render-pass:film-occlusion",
        source: "film.shading.occlusion",
        targets: 4,
        bytes: area * (HALF + DEPTH + HALF + HALF),
        passes: passes(samples, 2 * samples),
      });
    if (shading?.probes !== undefined) {
      const probes: IAutoMovieFilmShading.IProbes = shading.probes;
      const count: number = (["x", "y", "z"] as const).reduce(
        (product: number, axis: "x" | "y" | "z"): number =>
          product *
          (Math.floor(
            (probes.max[axis] - probes.min[axis]) / probes.spacing + 1e-9,
          ) +
            1),
        1,
      );
      rows.push({
        owner: "render-pass:film-probes",
        source: "film.shading.probes",
        targets: 2,
        bytes: 6 * PROBE_FACE * PROBE_FACE * (FLOAT + DEPTH) + 9 * count * FLOAT,
        passes: passes(PROBE_RENDERS * count, 0),
      });
    }
    if ((props.subject.scene.medium ?? null) !== null)
      rows.push({
        owner: "render-pass:film-medium",
        source: "scene.medium",
        targets: 1,
        bytes: area * HALF,
        passes: passes(0, 2 * samples),
      });

    // Rows for what is known, gaps for what the missing raster leaves unknown.
    const sized: boolean = settings !== undefined;
    const counted: boolean = sized || !glare;
    function write(
      entry: AutoMovieEngineRenderMeasureTypes.IFilmStageRow,
      metric: AutoMovieRenderMetric,
      cost: number,
      kind: "runtime" | "pass",
    ): void {
      if (cost !== 0) props.add(entry.owner, entry.source, metric, cost, kind);
    }
    for (const entry of rows) {
      if (sized) {
        write(entry, "textures", entry.targets, "runtime");
        write(entry, "textureBytes", entry.bytes, "runtime");
      }
      if (counted) {
        write(entry, "drawCalls", entry.passes.draws, "pass");
        write(entry, "triangles", entry.passes.triangles, "pass");
      }
    }
    const unknown: AutoMovieRenderMetric[] = [
      ...(sized ? [] : (["textures", "textureBytes"] as const)),
      ...(counted ? [] : (["drawCalls", "triangles"] as const)),
    ];
    for (const metric of unknown)
      props.gaps.push({
        metric,
        status: "not-run",
        reason:
          "the film stage's targets and glare passes are sized by the beauty pass's drawing buffer, and no target settings were supplied",
        remedy:
          "pass the render target settings whose width, height and pixel ratio the beauty pass draws at",
      });
    function sum(
      read: (entry: AutoMovieEngineRenderMeasureTypes.IFilmStageRow) => number,
    ): number {
      return rows.reduce(
        (
          total: number,
          entry: AutoMovieEngineRenderMeasureTypes.IFilmStageRow,
        ): number => total + read(entry),
        0,
      );
    }
    return {
      targets: sized
        ? sum(
            (entry: AutoMovieEngineRenderMeasureTypes.IFilmStageRow): number =>
              entry.targets,
          )
        : null,
      bytes: sized
        ? sum(
            (entry: AutoMovieEngineRenderMeasureTypes.IFilmStageRow): number =>
              entry.bytes,
          )
        : null,
      drawCalls: counted
        ? sum(
            (entry: AutoMovieEngineRenderMeasureTypes.IFilmStageRow): number =>
              entry.passes.draws,
          )
        : null,
      triangles: counted
        ? sum(
            (entry: AutoMovieEngineRenderMeasureTypes.IFilmStageRow): number =>
              entry.passes.triangles,
          )
        : null,
    };
  }

  interface IMeasureRenderInventoryPopulation {
    triangles: number;
    vertices: number;
    drawCalls: number;
    space: IAutoMovieSpace | null;
    groundBytes: number;
    instanceSlots: number;
    instanceChunks: number;
    simulatedNodes: number;
  }

  interface IMeasureRenderInventorySimulation {
    triangles: number;
    vertices: number;
    drawCalls: number;
    instanceSlots: number;
    simulatedNodes: number;
    simulatedBytes: number;
    fluidCells: number;
    fluidParticles: number;
    unmeasured: string[];
    unsolved: IAutoMovieRenderWaterBody[];
  }

  /*
   * Quads one grid axis of `count` cells spans.
   *
   * A single cell spans none, which is what makes a one-cell-wide pond a line
   * rather than a surface: it draws nothing at all, and inventing a sliver for it
   * would be inventing geometry. The panel beside it needs no such helper because
   * the soft-body domain publishes its own drawn triangle count; the fluid budget
   * states cells and faces but not the surface it draws, so this is derived here
   * from the grid the surface geometry reads.
   */
  function quads(count: number): number {
    return count > 1 ? count - 1 : 0;
  }

  /*
   * Read one stated prototype cost, refusing a value no renderer could hold.
   *
   * A negative vertex count is an authoring or adapter mistake, and
   * multiplying one by ten thousand instances would put a fabricated number into
   * the one report that exists to hold real ones.
   */
  function statedPrototype(
    cost: IAutoMovieRenderPrototypeCost | null,
    cited: string,
  ): IAutoMovieRenderPrototypeCost | null {
    if (cost === null) return null;
    for (const [field, value] of [
      ["vertices", cost.vertices],
      ["triangles", cost.triangles],
    ] as const)
      if (value < 0)
        throw new Error(
          `render inventory cannot measure ${cited} prototype: ${field} must be at or above zero, but was ${value}`,
        );
    return cost;
  }

  /*
   * Device bytes one instanced prototype's own buffers occupy.
   */
  function prototypeBytes(cost: IAutoMovieRenderPrototypeCost): number {
    return (
      cost.vertices *
        (AutoMovieEnginePositionBytes +
          AutoMovieEngineNormalBytes +
          AutoMovieEngineUvBytes) +
      cost.triangles * 3 * AutoMovieEngineIndexBytes
    );
  }

  interface IMeasureRenderSimulationBatch {
    part: string;
    instances: number;
    material: string | null;
    cost: IAutoMovieRenderPrototypeCost | null;
  }

  /*
   * Bytes of one RGBA half-float texel, a medium march target's.
   */
  const HALF: number = 8;

  /*
   * Bytes one feed render-target pixel holds: four for its RGBA8 colour texture
   * and four for the 24-bit depth renderbuffer three.js gives a
   * `WebGLRenderTarget` by default, stored in a 32-bit word.
   */
  const FEED_BYTES_PER_PIXEL: number = 8;

  interface IMeasureRenderFeedsStage {
    targets: number;
    bytes: number;
  }

  /*
   * Bytes of one RGBA 32-bit float texel.
   */
  const FLOAT: number = 16;

  /*
   * Bytes of one depth texel: three.js's default depth texture and depth
   * renderbuffer hold 24 bits in a 32-bit word.
   */
  const DEPTH: number = 4;

  /*
   * Side of one probe cube face in texels, as the probe bake draws it.
   */
  const PROBE_FACE: number = 32;

  /*
   * Scene renders one probe bake makes per probe: six faces of radiance and the
   * same six again with the back-face material.
   */
  const PROBE_RENDERS: number = 12;
}
