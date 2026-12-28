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
    !Number.isFinite(about.x) ||
    !Number.isFinite(about.y) ||
    !Number.isFinite(about.z) ||
    Math.abs(about.x) > MAX_COORD ||
    Math.abs(about.y) > MAX_COORD ||
    Math.abs(about.z) > MAX_COORD
  )
    return false;
  const checkOrder: boolean = moments.size > 1;
  for (const [id, row] of moments) {
    if (checkOrder && ARRAY_INDEX_KEY.test(id)) return false;
    if (
      !Number.isFinite(row.mass) ||
      row.mass < 0 ||
      row.mass > MAX_MASS
    )
      return false;
    const { x: cx, y: cy, z: cz } = row.centerOfMass;
    if (
      !Number.isFinite(cx) ||
      !Number.isFinite(cy) ||
      !Number.isFinite(cz) ||
      Math.abs(cx) > MAX_COORD ||
      Math.abs(cy) > MAX_COORD ||
      Math.abs(cz) > MAX_COORD
    )
      return false;
    const { x: ix, y: iy, z: iz } = row.inertia;
    if (
      !Number.isFinite(ix) ||
      !Number.isFinite(iy) ||
      !Number.isFinite(iz) ||
      Math.abs(ix) > MAX_INERTIA ||
      Math.abs(iy) > MAX_INERTIA ||
      Math.abs(iz) > MAX_INERTIA
    )
      return false;
    const { x: qx, y: qy, z: qz, w: qw } = row.inertiaRotation;
    if (
      !Number.isFinite(qx) ||
      !Number.isFinite(qy) ||
      !Number.isFinite(qz) ||
      !Number.isFinite(qw) ||
      Math.abs(qx) > MAX_QUAT ||
      Math.abs(qy) > MAX_QUAT ||
      Math.abs(qz) > MAX_QUAT ||
      Math.abs(qw) > MAX_QUAT
    )
      return false;
  }
  return true;
}
