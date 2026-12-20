import type { IAutoMovieInspectionPickHit } from "@automovie/interface";

import { hasCaptureRecordFields as isObject } from "../capture-journal/hasCaptureRecordFields";

/** Admit one stored hit and its optional bone binding. */
export function isCapturePickHit(
  value: unknown,
): value is IAutoMovieInspectionPickHit {
  if (!isObject(value)) return false;
  const {
    path,
    node,
    bone,
    material,
    materialType,
    opaque,
    depth,
    point,
    surface,
  }: Partial<Record<keyof IAutoMovieInspectionPickHit, unknown>> = value;
  return (
    typeof path === "string" &&
    typeof node === "string" &&
    (bone === null ||
      (isObject(bone) &&
        typeof bone.name === "string" &&
        typeof bone.weight === "number")) &&
    (material === null || typeof material === "string") &&
    typeof materialType === "string" &&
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
    )
  );
}
