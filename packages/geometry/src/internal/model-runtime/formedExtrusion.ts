import type {
  IAutoMovieModelShape,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { orient2d } from "../binary64/orient2d";
import { weldDistance } from "../mesh-topology/weldDistance";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { outlinePoints } from "../model-form/outlinePoints";
import { prismCell } from "../model-form/prismCell";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { formedForms } from "./formedForms";

/**
 * Morph a flat-depth extrusion across forming rows that share the same outline
 * ring lengths by picking one shared 2D triangulation across valid compatible rows.
 *
 * Invalid self-intersecting rows are reported via `attempt` (`FormFailure`) and
 * excluded; rows with inverted winding, inverted triangles, or collapsed
 * midpoint interpolation (`t = 0.5`) receive an unsupported finding with no
 * morph target on any cell while preserving valid sibling rows and rest geometry.
 */
export function formedExtrusion(
  own: IAutoMovieModelShapeExtrusion,
  ownForms: readonly IModelForm[],
  rows: readonly {
    readonly row: number;
    readonly name: string;
    readonly shape: IAutoMovieModelShape;
  }[],
  attempt: <T>(row: number, run: () => T) => T | undefined,
  tell: (name: string, reason: string) => void,
): readonly IModelForm[] | null {
  if (
    rows.length === 0 ||
    own.course ||
    !(own.depth !== undefined &&
    own.depth > 0)
  )
    return null;
  const ownOuter: IAutoMovieVector2[] = outlinePoints(own.outer);
  const ownHoles: IAutoMovieVector2[][] = (own.holes ?? []).map(outlinePoints);
  const ownDepth: number = own.depth;
  const ownFlat: IAutoMovieVector2[] = [...ownOuter, ...ownHoles.flat()];
  const ownRegion = triangulateRegion(ownOuter, ownHoles, "extrusion");
  if (!ownRegion.success) return null;
  const ownOuterArea: number = measurePlanarArea(ownOuter);
  const ownHoleAreas: readonly number[] = ownHoles.map(measurePlanarArea);

  const entries: {
    readonly name: string;
    readonly candidate: ICandidate | null;
    readonly rejected: boolean;
  }[] = [];
  for (const { row, name, shape } of rows) {
    if (
      shape.type !== "extrusion" ||
      shape.course ||
      !(shape.depth !== undefined && shape.depth > 0)
    ) {
      entries.push({ name, candidate: null, rejected: true });
      continue;
    }
    const read = attempt(row, (): ICandidate => {
      const outer: IAutoMovieVector2[] = outlinePoints(shape.outer);
      const holes: IAutoMovieVector2[][] = (shape.holes ?? []).map(
        outlinePoints,
      );
      const region = triangulateRegion(outer, holes, "extrusion");
      if (!region.success)
        throw new FormFailure("model.extrusion", region.errors);
      return {
        outer,
        holes,
        flat: [...outer, ...holes.flat()],
        depth: shape.depth!,
        triangles: region.value.triangles,
        sourceIndices: region.value.sourceIndices,
      };
    });
    if (read === undefined) continue;
    const sameRings: boolean =
      read.outer.length === ownOuter.length &&
      read.holes.length === ownHoles.length &&
      read.holes.every(
        (hole: readonly IAutoMovieVector2[], h: number): boolean =>
          hole.length === ownHoles[h]!.length,
      );
    const sameWinding: boolean =
      sameRings &&
      measurePlanarArea(read.outer) * ownOuterArea > 0 &&
      read.holes.every(
        (hole: readonly IAutoMovieVector2[], h: number): boolean =>
          measurePlanarArea(hole) * ownHoleAreas[h]! > 0,
      );
    entries.push({
      name,
      candidate: sameWinding ? read : null,
      rejected: !sameWinding,
    });
  }

  const ownCandidate: ICandidate = {
    outer: ownOuter,
    holes: ownHoles,
    flat: ownFlat,
    depth: ownDepth,
    triangles: ownRegion.value.triangles,
    sourceIndices: ownRegion.value.sourceIndices,
  };
  const matching: ICandidate[] = entries
    .map((entry) => entry.candidate)
    .filter((candidate): candidate is ICandidate => candidate !== null);

  if (matching.length === 0) {
    if (entries.length === 0) return formedForms(ownForms, [], tell);
    return formedForms(
      ownForms,
      entries.map(({ name }) => ({ name, forms: [] })),
      tell,
    );
  }

  // Strictly convex simple polygons with matching winding and non-collapsing
  // midpoint (`t = 0.5`) keep their single `prismCell` with 1-to-1 `sections`.
  if (ownHoles.length === 0 && ownForms.length === 1) {
    const ownSign: number = strictConvexSign(ownOuter, ownDepth);
    if (
      ownSign !== 0 &&
      matching.every((c: ICandidate): boolean => strictConvexSign(c.outer, c.depth) === ownSign)
    ) {
      const shapes = entries.map(({ name, candidate }) => {
        if (candidate === null) return { name, forms: [] };
        const mid: IAutoMovieVector2[] = midpointRing(ownOuter, candidate.outer);
        const midDepth: number = 0.5 * (ownDepth + candidate.depth);
        if (strictConvexSign(mid, midDepth) !== ownSign)
          return { name, forms: [] };
        const cell: IModelForm | null = prismCell(
          ownSign > 0 ? candidate.outer : [...candidate.outer].reverse(),
          candidate.depth,
        );
        return { name, forms: cell === null ? [] : [cell] };
      });
      return formedForms(ownForms, shapes, tell);
    }
  }

  const allCandidates: readonly ICandidate[] = [ownCandidate, ...matching];
  let best: {
    readonly tris: readonly Triangle[];
    readonly admittedCount: number;
    readonly ownFlatCount: number;
    readonly totalFlat: number;
  } | null = null;

  for (const candidate of allCandidates) {
    const { triangles, sourceIndices } = candidate;
    const tris: Triangle[] = [];
    let validOnOwn: boolean = true;
    let ownFlatCount: number = 0;
    for (let t: number = 0; t < triangles.length; t += 3) {
      const a: number = sourceIndices[triangles[t]!]!;
      const b: number = sourceIndices[triangles[t + 1]!]!;
      const c: number = sourceIndices[triangles[t + 2]!]!;
      const pa: IAutoMovieVector2 = ownFlat[a]!;
      const pb: IAutoMovieVector2 = ownFlat[b]!;
      const pc: IAutoMovieVector2 = ownFlat[c]!;
      const sign: number = orient2d(pa.x, pa.y, pb.x, pb.y, pc.x, pc.y);
      if (sign < 0) {
        validOnOwn = false;
        break;
      }
      if (sign === 0) ++ownFlatCount;
      tris.push([a, b, c]);
    }
    if (!validOnOwn || tris.length === 0) continue;
    const activeTris: readonly Triangle[] =
      ownFlatCount === 0
        ? tris
        : tris.filter(([a, b, c]) => {
            const pa: IAutoMovieVector2 = ownFlat[a]!;
            const pb: IAutoMovieVector2 = ownFlat[b]!;
            const pc: IAutoMovieVector2 = ownFlat[c]!;
            return orient2d(pa.x, pa.y, pb.x, pb.y, pc.x, pc.y) > 0;
          });
    if (activeTris.length === 0) continue;
    let admittedCount: number = 0;
    let totalFlat: number = 0;
    for (const check of matching) {
      const verdict = checkTriangulationRow(ownFlat, check.flat, activeTris);
      if (verdict.admitted) ++admittedCount;
      totalFlat += verdict.flat;
    }
    if (
      best === null ||
      admittedCount > best.admittedCount ||
      (admittedCount === best.admittedCount &&
        (ownFlatCount < best.ownFlatCount ||
          (ownFlatCount === best.ownFlatCount && totalFlat < best.totalFlat)))
    )
      best = { tris: activeTris, admittedCount, ownFlatCount, totalFlat };
    if (
      best.admittedCount === matching.length &&
      best.ownFlatCount === 0 &&
      best.totalFlat === 0
    )
      break;
  }

  if (best === null) {
    return formedForms(
      ownForms,
      entries.map(({ name }) => ({ name, forms: [] })),
      tell,
    );
  }

  const kept: { readonly cell: IModelForm; readonly tri: Triangle }[] = [];
  for (const tri of best.tris) {
    const [a, b, c] = tri;
    const cell: IModelForm | null = prismCell(
      [ownFlat[a]!, ownFlat[b]!, ownFlat[c]!],
      ownDepth,
    );
    if (cell !== null) kept.push({ cell, tri });
  }
  if (kept.length === 0) {
    return formedForms(
      ownForms,
      entries.map(({ name }) => ({ name, forms: [] })),
      tell,
    );
  }

  const keptTris: readonly Triangle[] = kept.map(({ tri }) => tri);
  const baseForms: readonly IModelForm[] = kept.map(({ cell }) => cell);
  const shapes = entries.map(({ name, candidate }) => {
    if (candidate === null) return { name, forms: [] };
    if (!checkTriangulationRow(ownFlat, candidate.flat, keptTris).admitted)
      return { name, forms: [] };
    return {
      name,
      forms: kept.map(
        ({ cell, tri }): IModelForm => ({
          ...cell,
          sections: triangleSections(candidate.flat, tri, candidate.depth),
        }),
      ),
    };
  });
  return formedForms(baseForms, shapes, tell);
}

interface ICandidate {
  readonly outer: readonly IAutoMovieVector2[];
  readonly holes: readonly (readonly IAutoMovieVector2[])[];
  readonly flat: readonly IAutoMovieVector2[];
  readonly depth: number;
  readonly triangles: readonly number[];
  readonly sourceIndices: readonly number[];
}

type Triangle = readonly [number, number, number];

/**
 * Verify that every triangle in `tris` stays positively oriented at both the
 * target (`t = 1`) and midpoint (`t = 0.5`) so no cell inverts or collapses.
 */
function checkTriangulationRow(
  ownFlat: readonly IAutoMovieVector2[],
  targetFlat: readonly IAutoMovieVector2[],
  tris: readonly Triangle[],
): { readonly admitted: boolean; readonly flat: number } {
  let flat: number = 0;
  for (const [a, b, c] of tris) {
    const ta: IAutoMovieVector2 = targetFlat[a]!;
    const tb: IAutoMovieVector2 = targetFlat[b]!;
    const tc: IAutoMovieVector2 = targetFlat[c]!;
    const targetSign: number = orient2d(ta.x, ta.y, tb.x, tb.y, tc.x, tc.y);
    if (targetSign < 0) return { admitted: false, flat };
    if (targetSign === 0) {
      ++flat;
      return { admitted: false, flat };
    }
    const oa: IAutoMovieVector2 = ownFlat[a]!;
    const ob: IAutoMovieVector2 = ownFlat[b]!;
    const oc: IAutoMovieVector2 = ownFlat[c]!;
    const midSign: number = orient2d(
      0.5 * (oa.x + ta.x),
      0.5 * (oa.y + ta.y),
      0.5 * (ob.x + tb.x),
      0.5 * (ob.y + tb.y),
      0.5 * (oc.x + tc.x),
      0.5 * (oc.y + tc.y),
    );
    if (midSign <= 0)
      return { admitted: false, flat: flat + (midSign === 0 ? 1 : 0) };
  }
  return { admitted: true, flat };
}

function midpointRing(
  a: readonly IAutoMovieVector2[],
  b: readonly IAutoMovieVector2[],
): IAutoMovieVector2[] {
  const out: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(a.length);
  for (let i: number = 0; i < a.length; ++i) {
    const p: IAutoMovieVector2 = a[i]!;
    const q: IAutoMovieVector2 = b[i]!;
    out[i] = { x: 0.5 * (p.x + q.x), y: 0.5 * (p.y + q.y) };
  }
  return out;
}

/**
 * Return `+1` or `-1` when `ring` is strictly convex with no consecutive
 * duplicates or collinear corners within `prismCell`'s weld tolerance, else `0`.
 */
function strictConvexSign(
  ring: readonly IAutoMovieVector2[],
  depth: number,
): number {
  const n: number = ring.length;
  if (n < 3) return 0;
  let reach: number = depth / 2;
  for (let i: number = 0; i < n; ++i) {
    const p: IAutoMovieVector2 = ring[i]!;
    reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
  }
  const tolerance: number = weldDistance(reach);
  let winding: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const prev: IAutoMovieVector2 = ring[i === 0 ? n - 1 : i - 1]!;
    const curr: IAutoMovieVector2 = ring[i]!;
    const next: IAutoMovieVector2 = ring[i + 1 < n ? i + 1 : 0]!;
    if (hypotBinary64(curr.x - prev.x, curr.y - prev.y) <= tolerance) return 0;
    const dx: number = next.x - prev.x;
    const dy: number = next.y - prev.y;
    const span: number = hypotBinary64(dx, dy);
    if (span <= tolerance) return 0;
    const dist: number =
      (curr.x - prev.x) * (dy / span) - (curr.y - prev.y) * (dx / span);
    if (Math.abs(dist) <= tolerance) return 0;
    const sign: number = Math.sign(
      orient2d(prev.x, prev.y, curr.x, curr.y, next.x, next.y),
    );
    if (sign === 0) return 0;
    if (winding === 0) winding = sign;
    else if (winding !== sign) return 0;
  }
  return winding;
}

function triangleSections(
  flat: readonly IAutoMovieVector2[],
  [a, b, c]: Triangle,
  depth: number,
): IModelForm.Ends {
  const p0: IAutoMovieVector2 = flat[a]!;
  const p1: IAutoMovieVector2 = flat[b]!;
  const p2: IAutoMovieVector2 = flat[c]!;
  const halfZ: number = depth / 2;
  const cx: number = (p0.x + p1.x + p2.x) / 3;
  const cy: number = (p0.y + p1.y + p2.y) / 3;
  return [
    {
      centre: { x: cx, y: cy, z: -halfZ },
      points: [
        { x: p0.x, y: p0.y, z: -halfZ },
        { x: p1.x, y: p1.y, z: -halfZ },
        { x: p2.x, y: p2.y, z: -halfZ },
      ],
    },
    {
      centre: { x: cx, y: cy, z: halfZ },
      points: [
        { x: p0.x, y: p0.y, z: halfZ },
        { x: p1.x, y: p1.y, z: halfZ },
        { x: p2.x, y: p2.y, z: halfZ },
      ],
    },
  ];
}
