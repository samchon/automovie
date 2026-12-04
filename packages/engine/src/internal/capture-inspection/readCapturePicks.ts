import { hasCaptureRecordFields as isObject } from "../capture-journal/hasCaptureRecordFields";
import type { IAutoMovieInspectionPick, IAutoMovieInspectionPickHit } from "@automovie/interface";

/**
 * Read the picks a drawn row records: what lies under each point the capture
 * request asked, in the request's order.
 *
 * @param value A drawn row's parsed `picks` member.
 * @returns The picks, or null when the value is not an array of picks, each
 *   with its point, its hits nearest first and the paths it skipped.
 */
export function readCapturePicks(value: unknown): IAutoMovieInspectionPick[] | null {
  return Array.isArray(value) && value.every(isPick) ? value : null;
}

/** Admit the result of one stored pick request. */
function isPick(value: unknown): value is IAutoMovieInspectionPick {
  if (!isObject(value)) return false;
  const { point, hits, skipped }: Readonly<Record<string, unknown>> = value;
  return (
    isObject(point) &&
    typeof point.u === "number" &&
    typeof point.v === "number" &&
    Array.isArray(hits) &&
    hits.every(isHit) &&
    Array.isArray(skipped) &&
    skipped.every((path: unknown): boolean => typeof path === "string")
  );
}

/** Admit one stored hit and its optional bone binding. */
function isHit(value: unknown): value is IAutoMovieInspectionPickHit {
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
    typeof point.z === "number"
  );
}
