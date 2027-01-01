import type { IMeshSheetEntry } from "../IMeshSheetEntry";
import { midpoint } from "../../scalar-arithmetic/scalarArithmetic/midpoint";

/** Box one face without intermediate array allocations. */
export function boundMeshFace(
  indices: ArrayLike<number>,
  positions: ArrayLike<number>,
  face: number,
): IMeshSheetEntry {
  const base: number = 3 * face;
  const a: number = 3 * indices[base]!;
  const b: number = 3 * indices[base + 1]!;
  const c: number = 3 * indices[base + 2]!;
  const ax: number = positions[a]!;
  const ay: number = positions[a + 1]!;
  const az: number = positions[a + 2]!;
  const bx: number = positions[b]!;
  const by: number = positions[b + 1]!;
  const bz: number = positions[b + 2]!;
  const cx: number = positions[c]!;
  const cy: number = positions[c + 1]!;
  const cz: number = positions[c + 2]!;
  const lx: number = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
  const ly: number = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
  const lz: number = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz;
  const hx: number = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
  const hy: number = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
  const hz: number = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz;
  return {
    face,
    low: [lx, ly, lz],
    high: [hx, hy, hz],
    centre: [midpoint(lx, hx), midpoint(ly, hy), midpoint(lz, hz)],
  };
}
