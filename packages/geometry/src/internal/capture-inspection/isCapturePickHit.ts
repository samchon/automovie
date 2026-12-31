import type { IAutoMovieInspectionPickHit } from "@automovie/interface";

import { hasCaptureRecordFields } from "../capture-journal/hasCaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { SHA256_DIGEST_PATTERN } from "../model-validation/SHA256_DIGEST_PATTERN";

/** Admit one stored hit and whatever its owners told of it. */
export function isCapturePickHit(
  value: unknown,
): value is IAutoMovieInspectionPickHit {
  if (!hasCaptureRecordFields(value)) return false;
  const {
    path,
    opaque,
    depth,
    point,
    surface,
    attributes,
  }: Partial<Record<keyof IAutoMovieInspectionPickHit, unknown>> = value;
  return (
    typeof path === "string" &&
    typeof opaque === "boolean" &&
    typeof depth === "number" &&
    hasCaptureRecordFields(point) &&
    typeof point.x === "number" &&
    typeof point.y === "number" &&
    typeof point.z === "number" &&
    hasCaptureRecordFields(surface) &&
    typeof surface.path === "string" &&
    typeof surface.topology === "string" &&
    SHA256_DIGEST_PATTERN.test(surface.topology) &&
    isCount(surface.corner) &&
    isTriangleWeights(surface.barycentric) &&
    Array.isArray(attributes) &&
    attributes.every(isAttribute)
  );
}

/**
 * Rounding of a weight sum. A hit divides three terms of one sign by their
 * rounded sum, which leaves at most three units of roundoff, and the sum taken
 * here adds two. `Number.EPSILON` is two units.
 */
const WEIGHT_ROUNDING: number = 4 * Number.EPSILON;

/** Whether three weights place a point within its triangle. */
function isTriangleWeights(value: unknown): boolean {
  if (!Array.isArray(value) || value.length !== 3) return false;
  let sum: number = 0;
  for (const weight of value) {
    if (typeof weight !== "number" || weight < 0) return false;
    sum += weight;
  }
  return Math.abs(sum - 1) <= WEIGHT_ROUNDING;
}

function isAttribute(value: unknown): boolean {
  return (
    hasCaptureRecordFields(value) &&
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    (typeof value.value === "string" || typeof value.value === "number") &&
    (value.unit === undefined || typeof value.unit === "string") &&
    (value.resolution === undefined || typeof value.resolution === "number")
  );
}
