import { arrangePlantingCluster as internalArrangePlantingCluster } from "../internal/planting-arrangement/arrangePlantingCluster";
import { plantingYaw as internalPlantingYaw } from "../internal/planting-arrangement/plantingYaw";
import { plantingCanopyBounds as internalPlantingCanopyBounds } from "../internal/planting-bounds/plantingCanopyBounds";
import { plantingBudget as internalPlantingBudget } from "../internal/planting-budget/plantingBudget";
import { growPlanting as internalGrowPlanting } from "../internal/planting-growth/growPlanting";
import { perpendicularFrame as internalPerpendicularFrame } from "../internal/planting-growth/perpendicularFrame";
import { lowerPlantingInstallation as internalLowerPlantingInstallation } from "../internal/planting-installation/lowerPlantingInstallation";
import { meshPlanting as internalMeshPlanting } from "../internal/planting-mesh/meshPlanting";
import { prepareMeshPlanting as internalPrepareMeshPlanting } from "../internal/planting-mesh/prepareMeshPlanting";
import { preparePlantingMesh as internalPreparePlantingMesh } from "../internal/planting-mesh/preparePlantingMesh";
import { preparePlantingContainsPoint as internalPreparePlantingContainsPoint } from "../internal/planting-pruning/preparePlantingContainsPoint";
import { preparePlantingPruningDistance as internalPreparePlantingPruningDistance } from "../internal/planting-pruning/preparePlantingPruningDistance";
import { validatePlantingCluster as internalValidatePlantingCluster } from "../internal/planting-validation/validatePlantingCluster";
import { validatePlantingDomain as internalValidatePlantingDomain } from "../internal/planting-validation/validatePlantingDomain";
import { validatePlantingInstallations as internalValidatePlantingInstallations } from "../internal/planting-validation/validatePlantingInstallations";

/** Shared planting growth operations. */
export namespace AutoMovieGeometryPlantingGrowthOperations {
  export const lowerPlantingInstallation = internalLowerPlantingInstallation;
  export const meshPlanting = internalMeshPlanting;
  export const validatePlantingCluster = internalValidatePlantingCluster;
  export const validatePlantingDomain = internalValidatePlantingDomain;
  export const validatePlantingInstallations = internalValidatePlantingInstallations;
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
