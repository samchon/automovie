import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import type {
  IAutoMovieConstraintValidation,
  IAutoMovieValidatePlantingCluster,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { arrangePlantingCluster } from "../planting-arrangement/arrangePlantingCluster";
import { validatePlantingInteger } from "./validatePlantingInteger";
import { validatePlantingNumeric } from "./validatePlantingNumeric";

/**
 * Admit a typed cluster's region, positive scale intervals and safe seed, and
 * refuse more members than find a place at the spacing.
 */
export function validatePlantingCluster(
  props: IAutoMovieValidatePlantingCluster.IProps,
): IAutoMovieConstraintValidation {
  const { cluster }: typeof props = props;
  const out: IAutoMovieViolationCollector = new AutoMovieGeometryViolationCollector();
  const root: string = "$input";

  validatePlantingInteger(
    out,
    `${root}.count`,
    "member count",
    cluster.count,
    1,
    Infinity,
  );
  validatePlantingNumeric(
    out,
    `${root}.extent.x`,
    "extent x",
    cluster.extent.x,
    0,
    false,
    Infinity,
  );
  validatePlantingNumeric(
    out,
    `${root}.extent.z`,
    "extent z",
    cluster.extent.z,
    0,
    false,
    Infinity,
  );
  const seed: number = Math.trunc(cluster.seed);
  if (seed !== cluster.seed || Math.abs(seed) > Number.MAX_SAFE_INTEGER)
    out.push(
      "type",
      `${root}.seed`,
      "cluster seed must be a safe integer",
      cluster.seed,
    );
  validatePlantingNumeric(
    out,
    `${root}.minSpacing`,
    "minimum spacing",
    cluster.minSpacing,
    0,
    false,
    Infinity,
  );
  for (const axis of ["x", "y", "z"] as const) {
    validatePlantingNumeric(
      out,
      `${root}.scale.min.${axis}`,
      `minimum scale ${axis}`,
      cluster.scale.min[axis],
      0,
      true,
      Infinity,
    );
    validatePlantingNumeric(
      out,
      `${root}.scale.max.${axis}`,
      `maximum scale ${axis}`,
      cluster.scale.max[axis],
      cluster.scale.min[axis],
      false,
      Infinity,
    );
  }
  validatePlantingNumeric(
    out,
    `${root}.yawJitter`,
    "yaw jitter",
    cluster.yawJitter,
    0,
    false,
    1,
  );

  const validation: IAutoMovieConstraintValidation = out.toValidation();
  if (!validation.success || cluster.minSpacing === 0) return validation;
  const { rejected } = arrangePlantingCluster(cluster);
  if (rejected > 0)
    out.push(
      "range",
      `${root}.count`,
      `only ${cluster.count - rejected} of ${cluster.count} members find a place ${cluster.minSpacing} m apart in the region`,
      cluster.count,
      rejected,
    );
  return out.toValidation();
}
