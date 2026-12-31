import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieVector3,
} from "@automovie/interface";

const MAX_MASS: number = 1e100;
const MAX_COORD: number = 1e50;
const MAX_INERTIA: number = 1e100;
const MAX_QUAT: number = 2;
const MAX_PARTS: number = 1e9;
const ARRAY_INDEX_KEY: RegExp = /^(?:0|[1-9]\d*)$/;

/**
 * Certify that `preparePhysicalInertiaTensor(rows)(rows, about)` cannot overflow
 * binary64 or produce non-finite entries, and that `Object.values(Object.fromEntries(moments))`
 * preserves the exact iteration order of `moments`.
 */
export function canDeferAggregateInertia(
  moments: ReadonlyMap<string, IAutoMovieCombinePhysicalMassProperties.IPart>,
  about: IAutoMovieVector3,
): boolean {
  if (moments.size === 0 || moments.size > MAX_PARTS) return false;
  if (
    Math.abs(about.x) <= MAX_COORD &&
    Math.abs(about.y) <= MAX_COORD &&
    Math.abs(about.z) <= MAX_COORD
  ) {
    // Reference point stays within overflow-safe coordinate range.
  } else {
    return false;
  }
  const checkOrder: boolean = moments.size > 1;
  for (const [id, row] of moments) {
    if (checkOrder && ARRAY_INDEX_KEY.test(id)) return false;
    if (row.mass >= 0 && row.mass <= MAX_MASS) {
      // Mass stays within overflow-safe range.
    } else {
      return false;
    }
    const { x: cx, y: cy, z: cz } = row.centerOfMass;
    if (
      Math.abs(cx) <= MAX_COORD &&
      Math.abs(cy) <= MAX_COORD &&
      Math.abs(cz) <= MAX_COORD
    ) {
      // Center of mass stays within overflow-safe range.
    } else {
      return false;
    }
    const { x: ix, y: iy, z: iz } = row.inertia;
    if (
      Math.abs(ix) <= MAX_INERTIA &&
      Math.abs(iy) <= MAX_INERTIA &&
      Math.abs(iz) <= MAX_INERTIA
    ) {
      // Principal inertia stays within overflow-safe range.
    } else {
      return false;
    }
    const { x: qx, y: qy, z: qz, w: qw } = row.inertiaRotation;
    if (
      Math.abs(qx) <= MAX_QUAT &&
      Math.abs(qy) <= MAX_QUAT &&
      Math.abs(qz) <= MAX_QUAT &&
      Math.abs(qw) <= MAX_QUAT
    ) {
      // Inertia rotation stays within overflow-safe range.
    } else {
      return false;
    }
  }
  return true;
}
