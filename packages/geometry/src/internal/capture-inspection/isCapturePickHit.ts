import type { IAutoMovieInspectionPickHit } from "@automovie/interface";

import { hasCaptureRecordFields as isObject } from "../capture-journal/hasCaptureRecordFields";

/** Admit one stored hit and whatever its owners told of it. */
export function isCapturePickHit(
  value: unknown,
): value is IAutoMovieInspectionPickHit {
  if (!isObject(value)) return false;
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
    isObject(point) &&
    typeof point.x === "number" &&
    typeof point.y === "number" &&
    typeof point.z === "number" &&
    isObject(surface) &&
    typeof surface.path === "string" &&
    typeof surface.topology === "string" &&
    typeof surface.corner === "number" &&
    Array.isArray(surface.barycentric) &&
    surface.barycentric.length === 3 &&
    surface.barycentric.every(
      (weight: unknown): boolean => typeof weight === "number",
    ) &&
    Array.isArray(attributes) &&
    attributes.every(isAttribute)
  );
}

function isAttribute(value: unknown): boolean {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    (typeof value.value === "string" || typeof value.value === "number") &&
    (value.unit === undefined || typeof value.unit === "string") &&
    (value.resolution === undefined || typeof value.resolution === "number")
  );
}
