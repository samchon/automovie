import type { IAutoMoviePlanarRegion, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { sumDoubledArea } from "../planar-area/sumDoubledArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";
import { planPieces } from "./planPieces";

/** Intersect each roof underside with the clear room and close only the exposed wall above it. */
export function roomCover(
  floor: readonly IAutoMoviePlanarRegion[], walls: readonly IRoomFace[], panels: readonly IRoomFace[],
  height: number, name: string, tell: (reason: string) => void,
): { faces: IRoomFace[]; sky: IRoomOpenSide[] } {
  type V = IAutoMovieVector3;
  const faces: IRoomFace[] = [];
  const sky: IRoomOpenSide[] = [];
  let uncovered = [...floor];
  for (const panel of panels) {
    if (!uncovered.length) break;
    const outline = { outer: panel.outline.map(({ x, z }) => ({ x, y: z })) };
    const cover = combinePlanarRegions(uncovered, [outline], "intersection");
    if (!cover.success) tell(cover.errors[0]!.reason);
    if (!cover.value?.length) continue;
    const rest = combinePlanarRegions(uncovered, [outline], "difference");
    if (!rest.success) tell(rest.errors[0]!.reason);
    uncovered = rest.value ?? uncovered;
    const p = panel.outline[0]!;
    const n = panel.normal;
    const lift = ({ x, y: z }: IAutoMovieVector2): V => ({
      x, z, y: p.y - (n.x * (x - p.x) + n.z * (z - p.z)) / n.y,
    });
    for (const region of cover.value) {
      const ring = (loop: readonly IAutoMovieVector2[], hole: boolean): V[] => {
        const row = loop.map(lift);
        if ((sumDoubledArea(loop, "x", "y") > 0) === hole) row.reverse();
        for (const [i, a] of row.entries()) extend(a, row[(i + 1) % row.length]!);
        return row;
      };
      faces.push({ ...panel, outline: ring(region.outer, false), holes: (region.holes ?? []).map((h) => ring(h, true)) });
    }
  }
  const flat = (row: readonly IAutoMovieVector2[]): V[] => row.map(({ x, y }) => ({ x, y: height, z: y }));
  for (const region of uncovered) {
    const parts = region.holes?.length ? planPieces(flat(region.outer), region.holes.map(flat)) : [flat(region.outer)];
    for (const outline of parts) {
      const xs = outline.map((p) => p.x);
      const zs = outline.map((p) => p.z);
      const width = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      sky.push({ id: name + "/sky/" + sky.length, width, outline });
    }
  }
  return { faces, sky };

  function extend(a: V, b: V): void {
    const span = hypotBinary64(b.x - a.x, b.z - a.z);
    if (span === 0) return;
    const x = (b.x - a.x) / span;
    const z = (b.z - a.z) / span;
    const along = (p: V): number => (p.x - a.x) * x + (p.z - a.z) * z;
    const on = (p: V): boolean => Math.abs((p.x - a.x) * z - (p.z - a.z) * x) <= weldDistance(span);
    for (const wall of walls) {
      if (wall.behind !== null || wall.normal.y || !wall.outline.every(on)) continue;
      const drawn = wall.outline.map((p) => ({ x: along(p), y: p.y }));
      const lo = Math.max(0, Math.min(...drawn.map((p) => p.x)));
      const hi = Math.min(span, Math.max(...drawn.map((p) => p.x)));
      if (hi <= lo) continue;
      const top = (u: number): number => a.y + (b.y - a.y) * u / span;
      const foot = Math.min(...drawn.map((p) => p.y));
      const whole = { outer: [{ x: lo, y: foot }, { x: hi, y: foot }, { x: hi, y: top(hi) }, { x: lo, y: top(lo) }] };
      const raised = combinePlanarRegions([whole], [{ outer: drawn }], "difference");
      if (!raised.success) tell(raised.errors[0]!.reason);
      const lift = ({ x: u, y }: IAutoMovieVector2): V => ({ x: a.x + x * u, y, z: a.z + z * u });
      for (const region of raised.value ?? []) faces.push({
        ...wall, outline: region.outer.map(lift), holes: (region.holes ?? []).map((ring) => ring.map(lift)), openings: [],
      });
    }
  }
}
