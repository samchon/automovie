import type {
  IAutoMoviePopulationLayoutGrid,
  IAutoMovieVector2,
} from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { beyondPlanarPad } from "../planar-outline/beyondPlanarPad";
import { placeInRing } from "../planar-outline/placeInRing";
import { gridPlace } from "./gridPlace";

/**
 * The places of a lattice that lie within its outline, border included, in the
 * order in which the members fill them; null for a lattice without an outline.
 */
export function gridPlaces(
  layout: IAutoMoviePopulationLayoutGrid,
  baseOnly: boolean = false,
): number[] | null {
  const { outline, rows, columns, layers = 1 } = layout;
  if (outline === undefined) return null;
  const ring: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(outline.length);
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < outline.length; ++i) {
    const p = outline[i]!;
    ring[i] = { x: p.x, y: p.z };
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const rounding: number = planarRounding(ring, "x", "y");
  const perLayer: number = rows * columns;
  // Horizontal coordinates (x, z) are identical across layers; test the base layer once.
  const base: number[] = [];
  if (ring.length === 0) return base;
  const probe: { x: number; y: number } = { x: 0, y: 0 };
  // Rows are monotone along Z. Search their represented coordinates,
  // retaining the same two-sided rounding band as the edge classifier.
  const spacing: number = layout.spacing.z;
  const step: number = Math.abs(spacing);
  const low: number = spacing < 0 ? -maxZ : minZ;
  const high: number = spacing < 0 ? -minZ : maxZ;
  function bound(after: boolean): number {
    let left: number = 0;
    let right: number = rows;
    while (left < right) {
      const middle: number = left + Math.floor((right - left) / 2);
      const z: number = middle * step;
      const before: boolean = after
        ? !beyondPlanarPad(z, high, rounding)
        : beyondPlanarPad(low, z, rounding);
      if (before) left = middle + 1;
      else right = middle;
    }
    return left;
  }
  const first: number = bound(false);
  const stop: number = bound(true);
  if (first === stop) return base;
  function consider(within: number): void {
    const { x, z } = gridPlace(layout, within);
    if (beyondPlanarPad(minX, x, rounding) || beyondPlanarPad(x, maxX, rounding)) return;
    probe.x = x;
    probe.y = z;
    if (placeInRing(probe, ring, rounding) >= 0) base.push(within);
  }
  if (layout.order === "columns") {
    for (let column: number = 0; column < columns; ++column)
      for (let row: number = first; row < stop; ++row) consider(column * rows + row);
  } else
    for (let i: number = first * columns; i < stop * columns; ++i) consider(i);
  if (baseOnly || layers <= 1) return base;
  const places: number[] = new Array<number>(base.length * layers);
  let write: number = 0;
  for (let layer: number = 0; layer < layers; ++layer) {
    const offset: number = layer * perLayer;
    for (let i: number = 0; i < base.length; ++i)
      places[write++] = offset + base[i]!;
  }
  return places;
}
