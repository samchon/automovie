import type { MirrorMeasure } from "./MirrorMeasure";
import { isRecord } from "./isRecord";

/**
 * Reflect a coordinate value across the body's median plane, x = 0.
 *
 * With M = diag(-1, 1, 1) a point becomes M p, a turning vector -M w, and a
 * rotation M R M, whose quaternion is (x, -y, -z, w). Undefined for a value of
 * another shape, such as a named target.
 */
export function reflectMeasure(
  measure: MirrorMeasure,
  value: unknown,
): unknown {
  if (!isRecord(value)) return undefined;
  if (measure === "transform") {
    const position: unknown = reflectMeasure("vector", value.position);
    const rotation: unknown = reflectMeasure("rotation", value.rotation);
    return position === undefined || rotation === undefined
      ? undefined
      : { ...value, position, rotation };
  }
  const { x, y, z } = value;
  if (typeof x !== "number" || typeof y !== "number" || typeof z !== "number")
    return undefined;
  if (measure === "vector") return { ...value, x: 0 - x };
  if (measure === "rotation" && typeof value.w !== "number") return undefined;
  return { ...value, y: 0 - y, z: 0 - z };
}
