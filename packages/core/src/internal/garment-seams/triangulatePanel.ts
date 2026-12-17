import type {
  IAutoMovieGeometryError,
  IAutoMovieVector2,
} from "@automovie/interface";

import { triangulatePolygon } from "../drawing-triangles/triangulatePolygon";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { planarCross } from "../planar-intersection/planarCross";
import type { ISewingMesh } from "./ISewingMesh";

/**
 * Keep collinear stations on the original sides of the clipped ears.
 * A private midpoint on each diagonal prevents a neighbouring panel from
 * sharing that diagonal when both its endpoints lie on seams.
 */
export function triangulatePanel(
  mesh: ISewingMesh,
  panel: string,
  ring: number[],
  particles: readonly number[],
  errors: IAutoMovieGeometryError[],
): void {
  const { flat, indices } = mesh;
  const corners: number[] = [];
  for (let i: number = 0; i < ring.length; ++i) {
    const a: IAutoMovieVector2 = flat[ring[(i + ring.length -
      1) %
      ring.length]!]!;
    const b: IAutoMovieVector2 = flat[ring[i]!]!;
    const c: IAutoMovieVector2 = flat[ring[(i + 1) % ring.length]!]!;
    const length: number = Math.hypot(c.x - a.x, c.y - a.y);
    const scale: number = Math.max(length, Math.abs(b.x), Math.abs(b.y));
    if (Math.abs(planarCross(a, b, c)) > 16 * Number.EPSILON * scale * length ||
        (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) <= 0)
      corners.push(i);
  }
  const polygon: IAutoMovieVector2[] = corners.map(
    (i: number): IAutoMovieVector2 => flat[ring[i]!]!,
  );
  const path: string = `panels[${panel}]`;
  if (!(measureDoubledPlanarArea(polygon) > 0)) {
    errors.push(
      ...refuseGeometry("mesh", "Collapsed or reversed panel", { path }).errors,
    );
    return;
  }
  const result = triangulatePolygon(polygon);
  if (!result.success) {
    for (const error of result.errors) errors.push({ ...error, path });
    return;
  }
  function add(point: IAutoMovieVector2): number {
    mesh.panels.push(panel);
    return flat.push(point) - 1;
  }
  const diagonals: Map<string, number> = new Map();
  for (const triangle of result.value) {
    const cycle: number[] = [];
    const [a, b, c] = triangle;
    const center: number = add({
      x: (polygon[a]!.x + polygon[b]!.x + polygon[c]!.x) / 3,
      y: (polygon[a]!.y + polygon[b]!.y + polygon[c]!.y) / 3,
    });
    for (let j: number = 0; j < 3; ++j) {
      const u: number = triangle[j]!;
      const v: number = triangle[(j + 1) % 3]!;
      if ((u + 1) % corners.length === v) {
        for (
          let k: number = corners[u]!;
          k !== corners[v]!;
          k = (k +
          1) % ring.length
        )
          cycle.push(ring[k]!);
      } else {
        const key: string = `${Math.min(u, v)}:${Math.max(u, v)}`;
        let middle: number | undefined = diagonals.get(key);
        if (middle === undefined) {
          middle = add({ x: (polygon[u]!.x + polygon[v]!.x) / 2,
            y: (polygon[u]!.y + polygon[v]!.y) / 2 });
          diagonals.set(key, middle);
        }
        cycle.push(ring[corners[u]!]!, middle);
      }
    }
    // Closing a tube can place both copies of a seam vertex in one ear.
    // Give each copy its own spoke to the center through a concentric ring.
    const boundary: number[] = cycle.filter(
      (i: number): boolean => i < particles.length,
    );
    const unique: Set<number> = new Set(
      boundary.map((i: number): number => particles[i]!),
    );
    let spokes: number[] = cycle;
    if (unique.size < boundary.length) {
      const origin: IAutoMovieVector2 = flat[center]!;
      spokes = cycle.map((i: number): number => add({
        x: (flat[i]!.x + origin.x) / 2, y: (flat[i]!.y + origin.y) / 2,
      }));
      for (let k: number = 0; k < cycle.length; ++k) {
        const next: number = (k + 1) % cycle.length;
        indices.push(
          cycle[k]!,
          cycle[next]!,
          spokes[next]!,
          cycle[k]!,
          spokes[next]!,
          spokes[k]!,
        );
      }
    }
    for (let k: number = 0; k < spokes.length; ++k)
      indices.push(spokes[k]!, spokes[(k + 1) % spokes.length]!, center);
  }
}
