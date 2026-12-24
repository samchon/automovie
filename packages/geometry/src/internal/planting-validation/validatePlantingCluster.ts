import type {
  IAutoMovieConstraintValidation,
  IAutoMovieValidatePlantingCluster,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { arrangePlantingCluster } from "../planting-arrangement/arrangePlantingCluster";
import { PLANTING_RECORD_BYTES } from "../planting-budget/PLANTING_RECORD_BYTES";
import { countPointsApart } from "../poisson-disk/countPointsApart";
import { PROGRAM_HEAP_BYTES } from "../program-memory/PROGRAM_HEAP_BYTES";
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
  if (!validation.success) return validation;
  const { count, extent, minSpacing } = cluster;
  const most: number = minSpacing === 0
    ? Infinity
    : countPointsApart(2 * extent.x, 2 * extent.z, minSpacing);
  if (count > most)
    out.push(
      "range",
      `${root}.count`,
      `the region holds at most ${most} members ${minSpacing} m apart, but ${count} are declared`,
      count,
      count - most,
    );
  else if (count * PLANTING_RECORD_BYTES > PROGRAM_HEAP_BYTES)
    out.push(
      "range",
      `${root}.count`,
      `${count} members take ${count * PLANTING_RECORD_BYTES} bytes, but a program holds ${PROGRAM_HEAP_BYTES}`,
      count,
      count - PROGRAM_HEAP_BYTES / PLANTING_RECORD_BYTES,
    );
  if (minSpacing === 0 || !out.toValidation().success)
    return out.toValidation();
  const { rejected } = arrangePlantingCluster(cluster);
  if (rejected > 0)
    out.push(
      "range",
      `${root}.count`,
      `only ${count - rejected} of ${count} members find a place ${minSpacing} m apart in the region`,
      count,
      rejected,
    );
  return out.toValidation();
}
