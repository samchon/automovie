import { arrangePlantingCluster as internalArrangePlantingCluster } from "../internal/planting-arrangement/arrangePlantingCluster";
import { preparePlantingPruningDistance as internalPreparePlantingPruningDistance } from "../internal/planting-pruning/preparePlantingPruningDistance";
import { preparePlantingMesh as internalPreparePlantingMesh } from "../internal/planting-mesh/preparePlantingMesh";
import { preparePlantingContainsPoint as internalPreparePlantingContainsPoint } from "../internal/planting-pruning/preparePlantingContainsPoint";
import { prepareMeshPlanting as internalPrepareMeshPlanting } from "../internal/planting-mesh/prepareMeshPlanting";
import { plantingBudget as internalPlantingBudget } from "../internal/planting-budget/plantingBudget";
import { growPlanting as internalGrowPlanting } from "../internal/planting-growth/growPlanting";
import { plantingCanopyBounds as internalPlantingCanopyBounds } from "../internal/planting-bounds/plantingCanopyBounds";
import { plantingYaw as internalPlantingYaw } from "../internal/planting-arrangement/plantingYaw";
import { perpendicularFrame as internalPerpendicularFrame } from "../internal/planting-growth/perpendicularFrame";

/** Shared planting growth operations. */
export namespace AutoMovieGeometryPlantingGrowthOperations {
  export const perpendicularFrame = internalPerpendicularFrame;
  export const plantingYaw = internalPlantingYaw;
  export const plantingCanopyBounds = internalPlantingCanopyBounds;
  export const growPlanting = internalGrowPlanting;
  export const plantingBudget = internalPlantingBudget;
  export const prepareMeshPlanting = internalPrepareMeshPlanting;
  export const preparePlantingContainsPoint = internalPreparePlantingContainsPoint;
  export const preparePlantingMesh = internalPreparePlantingMesh;
  export const preparePlantingPruningDistance = internalPreparePlantingPruningDistance;
  export const arrangePlantingCluster = internalArrangePlantingCluster;
}
