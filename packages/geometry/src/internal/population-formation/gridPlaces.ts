import type {
  IAutoMoviePopulationLayoutGrid,
  IAutoMovieVector2,
} from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "../planar-outline/placeInRing";
import { gridPlace } from "./gridPlace";

/**
 * The places of a lattice that lie within its outline, border included, in the
 * order in which the members fill them; null for a lattice without an outline.
 */
export function gridPlaces(
  layout: IAutoMoviePopulationLayoutGrid,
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
  const pad: number = 2 * rounding;
  const perLayer: number = rows * columns;
  // Horizontal coordinates (x, z) are identical across layers; test the base layer once.
  const base: number[] = [];
  const probe: { x: number; y: number } = { x: 0, y: 0 };
  for (let within: number = 0; within < perLayer; ++within) {
    const { x, z } = gridPlace(layout, within);
    if (x < minX - pad || x > maxX + pad || z < minZ - pad || z > maxZ + pad)
      continue;
    probe.x = x;
    probe.y = z;
    if (placeInRing(probe, ring, rounding) >= 0) base.push(within);
  }
  if (layers <= 1) return base;
  const places: number[] = new Array<number>(base.length * layers);
  let write: number = 0;
  for (let layer: number = 0; layer < layers; ++layer) {
    const offset: number = layer * perLayer;
    for (let i: number = 0; i < base.length; ++i)
      places[write++] = offset + base[i]!;
  }
  return places;
}
