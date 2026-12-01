import {
  type IAutoMovieValidatePlantingCluster,
  IAutoMovieValidation,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEnginePlantingMaxAttempts } from "../AutoMovieEnginePlantingMaxAttempts";
import { AutoMovieEnginePlantingMaxMembers } from "../AutoMovieEnginePlantingMaxMembers";
import { validateSoftInteger } from "./validateSoftInteger";
import { validateSoftNumeric } from "./validateSoftNumeric";
import { validateSoftVector } from "./validateSoftVector";

/*
 * Admit a typed cluster's region, positive scale intervals, safe seed
 * and bounded member/attempt counts. It does not prove all requested placements
 * fit; arrangement returns explicit rejected slots when sampling cannot satisfy
 * spacing.
 */
export function validatePlantingCluster(
  props: IAutoMovieValidatePlantingCluster.IProps,
): IAutoMovieValidation {
  const { cluster }: typeof props = props;
  const out: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  const root: string = "$input";

  validateSoftInteger(
    out,
    `${root}.count`,
    "member count",
    cluster.count,
    1,
    AutoMovieEnginePlantingMaxMembers,
  );
  validateSoftVector(out, `${root}.anchor`, cluster.anchor);
  validateSoftNumeric(
    out,
    `${root}.extent.x`,
    "extent x",
    cluster.extent.x,
    0,
    false,
    Infinity,
  );
  validateSoftNumeric(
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
  validateSoftNumeric(
    out,
    `${root}.minSpacing`,
    "minimum spacing",
    cluster.minSpacing,
    0,
    false,
    Infinity,
  );
  validateSoftInteger(
    out,
    `${root}.attempts`,
    "placement attempts",
    cluster.attempts,
    1,
    AutoMovieEnginePlantingMaxAttempts,
  );
  for (const axis of ["x", "y", "z"] as const) {
    validateSoftNumeric(
      out,
      `${root}.scale.min.${axis}`,
      `minimum scale ${axis}`,
      cluster.scale.min[axis],
      0,
      true,
      Infinity,
    );
    validateSoftNumeric(
      out,
      `${root}.scale.max.${axis}`,
      `maximum scale ${axis}`,
      cluster.scale.max[axis],
      cluster.scale.min[axis],
      false,
      Infinity,
    );
  }
  validateSoftNumeric(
    out,
    `${root}.yawJitter`,
    "yaw jitter",
    cluster.yawJitter,
    0,
    false,
    1,
  );

  return out.toValidation();
}
