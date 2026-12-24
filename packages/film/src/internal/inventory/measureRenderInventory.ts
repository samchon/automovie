import {
  AutoMovieGeometryRenderInventoryOperations,
  AutoMovieGeometryRenderMaterialOperations,
  AutoMovieGeometrySemanticMaskOperations,
  AutoMovieGeometryShadowAdmissionOperations,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  AutoMovieRenderMetric,
  IAutoMovieCompilerFilm,
  IAutoMovieConstraintError,
  IAutoMovieMaterial,
  IAutoMovieMeasureRenderInventory,
  IAutoMovieModel,
  IAutoMovieRenderAnalysisGap,
  IAutoMovieRenderInstanceSetCost,
  IAutoMovieRenderInventory,
  IAutoMovieRenderModelCost,
  IAutoMovieRenderOwnerCost,
  IAutoMovieRenderTotals,
  IAutoMovieResolveShadowProfile,
} from "@automovie/interface";

import type { IMeasureRenderMorphsResult } from "./IMeasureRenderMorphsResult";
import { inventoryError } from "./inventoryError";
import { measureInventoryFilmStage } from "./measureInventoryFilmStage";
import { measureInventoryPopulation } from "./measureInventoryPopulation";
import { measureInventorySimulation } from "./measureInventorySimulation";
import { measureRenderGeometryBytes } from "./measureRenderGeometryBytes";
import { measureRenderMorphs } from "./measureRenderMorphs";
import { measureRenderPasses } from "./measureRenderPasses";
import { measureRenderTextures } from "./measureRenderTextures";
import { prepareRenderModelCitations } from "./prepareRenderModelCitations";
import { validateInventory } from "./validateInventory";

export function measureRenderInventory(
  props: IAutoMovieMeasureRenderInventory.IProps,
): ReturnType<IAutoMovieCompilerFilm["inventory"]> {
  const { subject, settings, mask } = props;
  const byId: Map<string, IAutoMovieModel> = new Map();
  const errors: IAutoMovieConstraintError[] = validateInventory(props, byId);
  const citations: ReturnType<typeof prepareRenderModelCitations> = prepareRenderModelCitations(
    subject,
    byId,
    errors,
  );
  const shadows: IAutoMovieResolveShadowProfile.IResult = AutoMovieGeometryShadowAdmissionOperations.resolveShadowProfile({
    lights: subject.scene.lights,
    shadows: subject.scene.environment?.shadows ?? (settings === undefined ? null : {
      enabled: settings.shadowType !== "none", type: settings.shadowType === "none" ? "pcf" : settings.shadowType,
    }),
    ...(props.capabilities === undefined ? {} : { filters: props.capabilities.shadowFilters }),
  });
  if (!shadows.success)
    return { ...shadows, value: null, errors: [...errors, ...shadows.errors] };
  if (errors.length) return { success: false, value: null, errors };
  const { casters } = shadows.value;
  const owners: IAutoMovieRenderOwnerCost[] = [];
  const gaps: IAutoMovieRenderAnalysisGap[] = [];
  function add(
    owner: string, source: string, metric: AutoMovieRenderMetric, cost: number,
    kind: IAutoMovieRenderOwnerCost["kind"] = "own",
  ): void {
    if (!Number.isSafeInteger(cost) || cost < 0) {
      errors.push(
        inventoryError(
          source,
          cost,
          "The " + metric + " contribution exceeds the representable count.",
        ),
      );
      return;
    }
    owners.push({ owner, source, metric, cost, kind });
  }
  const costs: Map<string, IAutoMovieRenderModelCost> = new Map();
  for (const [id, citation] of citations)
    costs.set(id, AutoMovieGeometryRenderInventoryOperations.measureRenderModel(citation.model, citation.tier));
  const drawnModels: Set<string> = new Set();
  const flattenedModels: Set<string> = new Set();
  const instanceSets: IAutoMovieRenderInstanceSetCost[] = [];
  const population: ReturnType<typeof measureInventoryPopulation> = measureInventoryPopulation(
    {
      subject,
      nodeIndex: AutoMovieGeometrySemanticMaskOperations.semanticMaskNodeIndex(
        mask,
      ),
      costs,
      drawnModels,
      flattenedModels,
      add,
    },
    instanceSets,
  );

  const materials: Map<string, IAutoMovieMaterial> = new Map();
  let defaultMaterials: number = 0;
  let declared: ReturnType<typeof AutoMovieGeometryRenderMaterialOperations.prepareRenderMaterialTable> | undefined;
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
    // A simulated surface may select a material on an otherwise undrawn model.
    declared ??=
      AutoMovieGeometryRenderMaterialOperations.prepareRenderMaterialTable(subject.models);
    const resolution: AutoMovieGeometryRenderMaterialOperations.IRenderMaterialResolution =
      declared.get(material) ??
        AutoMovieGeometryRenderMaterialOperations.resolveRenderMaterialCandidates(material, []);
    if (resolution.success) materials.set(material, resolution.material);
    else errors.push(inventoryError(source, material, cited + ": " + resolution.message, "coverage"));
  }
  const simulation: ReturnType<typeof measureInventorySimulation> = measureInventorySimulation(
    {
      ...population,
      subject,
      gaps,
      add,
      cite,
    },
  );
  const { triangles, drawCalls, vertices, instanceSlots, simulatedNodes, simulatedBytes,
    fluidCells, fluidParticles, missing } = simulation;
  const passes: ReturnType<typeof measureRenderPasses> = measureRenderPasses({
    subject,
    byId,
    errors,
    casters,
    drawCalls,
    triangles,
    add,
  });
  if (errors.length) return { success: false, value: null, errors };
  const film: ReturnType<typeof measureInventoryFilmStage> = measureInventoryFilmStage(
    {
      subject,
      settings,
      drawCalls: passes.sceneDraws,
      triangles: passes.sceneTriangles,
      add,
      gaps,
    },
  );
  const { shadowMaps, feeds } = passes;
  const { textures, textureBytes, textureAllocations, errors: textureErrors } = measureRenderTextures(
    {
      subject,
      casters,
      byId,
      drawnModels,
      materials,
      defaultMaterials,
      add,
      gaps,
    },
  );
  const partial: readonly IAutoMovieConstraintError[] = [...population.errors, ...textureErrors];
  const geometryBytes: number = measureRenderGeometryBytes({
    base: population.groundBytes + simulatedBytes,
    byId,
    drawnModels,
    flattenedModels,
    costs,
    add,
  });
  let morphs: IMeasureRenderMorphsResult;
  try {
    morphs = measureRenderMorphs({ byId, drawnModels, add });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        ...errors,
        ...partial,
        inventoryError("$input.subject.models", null, error.message),
      ],
    };
  }
  const totals: IAutoMovieRenderTotals = {
    triangles: missing.has("triangles") || film.triangles === null
      ? null
      : passes.triangles + film.triangles,
    vertices: missing.has("vertices") ? null : vertices,
    drawCalls: missing.has("drawCalls") || film.drawCalls === null
      ? null
      : passes.drawCalls + film.drawCalls,
    materials: materials.size + defaultMaterials,
    textures: textureAllocations === null || film.targets === null
      ? null
      : textureAllocations + feeds.targets + film.targets + morphs.textures,
    textureBytes: textureBytes === null || film.bytes === null
      ? null
      : textureBytes + feeds.bytes + film.bytes + morphs.bytes,
    geometryBytes: missing.has("geometryBytes") ? null : geometryBytes,
    lights: subject.scene.lights.length,
    shadowMaps,
    nodes: subject.scene.nodes.length + Number(population.space !== null) + simulatedNodes,
    instanceSets: instanceSets.length,
    instanceSlots: missing.has("instanceSlots") ? null : instanceSlots,
    instanceChunks: population.instanceChunks,
    fluidCells: missing.has("fluidCells") ? null : fluidCells,
    fluidParticles: missing.has("fluidParticles") ? null : fluidParticles,
  };
  for (const [metric, count] of Object.entries(totals))
    if (count !== null && (!Number.isSafeInteger(count) || count < 0))
      errors.push(inventoryError("$input.subject", count, "The " + metric + " total exceeds the representable count."));
  if (errors.length)
    return { success: false, value: null, errors: [...errors, ...partial] };
  const compare: typeof AutoMovieGeometryText.compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;
  const value: IAutoMovieRenderInventory = {
    version: 1,
    textures,
    totals,
    gaps,
    models: [...costs.values()].sort((a, b): number =>
      compare(a.model, b.model),
    ),
    instanceSets: instanceSets.sort((a, b): number =>
      compare(a.instanceSet, b.instanceSet),
    ),
    owners: owners.sort(
      (a, b): number => compare(a.owner, b.owner) || compare(a.metric, b.metric),
    ),
  };
  return partial.length
    ? { ...shadows, success: false, value, errors: [...partial] }
    : { ...shadows, value };
}
