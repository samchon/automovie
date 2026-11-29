import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
} from "@automovie/interface";

/*
 * A drawn capture row's `picks`, decoded by the pick grammar alone: an array
 * of objects, each with its asked point, its hits nearest first and the paths
 * it could not read. Null when the value is not that array.
 */
export function readCapturePicks(
  value: unknown,
): IAutoMovieInspectionPick[] | null {
  return Array.isArray(value) && value.every(isPick) ? value : null;
}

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

function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
