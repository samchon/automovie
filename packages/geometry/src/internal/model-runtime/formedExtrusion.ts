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
import { extrusionRings } from "../model-form/extrusionRings";
import { outlinePoints } from "../model-form/outlinePoints";
import { prismCell } from "../model-form/prismCell";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { formedForms } from "./formedForms";
import { planFormIntervals } from "./planFormIntervals";
import { prepareFormBoundary } from "./prepareFormBoundary";

/**
 * Morph a flat-depth extrusion across forming rows that share the same outline
 * ring lengths by picking one shared 2D triangulation across valid compatible rows.
 *
 * Invalid self-intersecting rows are reported via `attempt` (`FormFailure`) and
 * excluded. The shared cap must remain positively oriented throughout each
 * played interval, including intervals next to a rejected row.
 */
export function formedExtrusion(
  own: IAutoMovieModelShapeExtrusion,
  ownForms: readonly IModelForm[],
  rows: readonly {
    readonly row: number;
    readonly name: string;
    readonly shape: IAutoMovieModelShape;
  }[],
  rowCount: number,
  attempt: <T>(row: number, run: () => T) => T | undefined,
  tell: (name: string, reason: string) => void,
): readonly IModelForm[] | null {
  if (
    rows.length === 0 ||
    own.course ||
    own.depth === undefined ||
    own.depth <= 0
  )
    return null;
  const rings = extrusionRings(own);
  const ownOuter = outlinePoints(rings.outer);
  const ownHoles = (rings.holes ?? []).map(outlinePoints);
  const ownDepth = own.depth;
  const ownFlat = [...ownOuter, ...ownHoles.flat()];
  const ownRegion = triangulateRegion(ownOuter, ownHoles, "extrusion");
  if (!ownRegion.success) return null;
  const winding = (ring: readonly IAutoMovieVector2[]): number =>
    Math.sign(measurePlanarArea(ring));
  const outerSign = winding(ownOuter);
  const holeSigns = ownHoles.map(winding);
  const prepared = new Map<IAutoMovieModelShapeExtrusion, ICandidate | null>();
  const entries: { row: number; name: string; candidate: ICandidate | null }[] = [];
  const positions: (readonly IAutoMovieVector2[] | undefined)[] = new Array(rowCount);
  // The score counts playable knots. A repeated drawing can occupy several
  // knots, while an incompatible outline can never contribute one.
  let eligible = 0;
  for (const { row, name, shape } of rows) {
    if (shape.type !== "extrusion" || shape.course || !shape.depth || shape.depth < 0) {
      entries.push({ row, name, candidate: null });
      continue;
    }
    let candidate = prepared.get(shape);
    if (candidate === undefined) {
      candidate = attempt(row, (): ICandidate | null => {
        const outlines = extrusionRings(shape);
        const outer = outlinePoints(outlines.outer);
        const holes = (outlines.holes ?? []).map(outlinePoints);
        const region = triangulateRegion(outer, holes, "extrusion");
        if (!region.success) throw new FormFailure("model.extrusion", region.errors);
        if (outer.length !== ownOuter.length || winding(outer) !== outerSign ||
          holes.length !== ownHoles.length || holes.some((hole, h) =>
            hole.length !== ownHoles[h]!.length || winding(hole) !== holeSigns[h]))
          return null;
        return {
          outer, holes, flat: [...outer, ...holes.flat()], depth: shape.depth!,
          triangles: region.value.triangles, sourceIndices: region.value.sourceIndices,
        };
      });
      if (candidate === undefined) continue;
      prepared.set(shape, candidate);
    }
    entries.push({ row, name, candidate });
    positions[row] = candidate?.flat;
    if (candidate) ++eligible;
  }

  const matching = [...prepared.values()].filter((row): row is ICandidate => row !== null);
  const rejected = (): readonly IModelForm[] =>
    formedForms(ownForms, entries.map(({ name }) => ({ name, forms: [] })), tell);
  if (!matching.length) return rejected();
  const depths = new Map<readonly IAutoMovieVector2[], number>([[ownFlat, ownDepth]]);
  for (const item of matching) depths.set(item.flat, item.depth);
  const boundary = prepareFormBoundary(ownFlat, depths, [ownOuter.length, ...ownHoles.map((h) => h.length)]);

  // A convex extrusion keeps its existing single prism whenever every played
  // interval preserves strict convexity. Otherwise try a common triangulation.
  if (!ownHoles.length && ownForms.length === 1) {
    const sign = strictConvexSign(ownOuter, ownDepth);
    if (sign && matching.every((c) => strictConvexSign(c.outer, c.depth) === sign)) {
      const n = ownOuter.length;
      const turns = ownOuter.map((_, i): Triangle =>
        sign > 0 ? [i, (i + 1) % n, (i + 2) % n] : [(i + 2) % n, (i + 1) % n, i]);
      const admitted = planFormIntervals(ownFlat, positions, turns, boundary);
      if (admitted.size === eligible) {
        const cells = new Map(matching.map((c) => {
          const cell = prismCell(sign > 0 ? c.outer : [...c.outer].reverse(), c.depth);
          return [c, cell ? [cell] : []] as const;
        }));
        return formedForms(ownForms, entries.map(({ name, candidate }) => ({
          name, forms: candidate ? cells.get(candidate)! : [],
        })), tell);
      }
    }
  }

  const plans = new Set<string>();
  let best: { tris: Triangle[]; admitted: ReadonlySet<number> } | undefined;
  for (const { triangles, sourceIndices } of [ownRegion.value, ...matching]) {
    const tris: Triangle[] = [];
    for (let t = 0; t < triangles.length; t += 3)
      tris.push([sourceIndices[triangles[t]!]!, sourceIndices[triangles[t + 1]!]!,
        sourceIndices[triangles[t + 2]!]!]);
    if (tris.length !== ownFlat.length + 2 * ownHoles.length - 2) continue;
    const key = tris.map((tri) => [...tri].sort((a, b) => a - b).join(","))
      .sort((a, b) => a < b ? -1 : a > b ? 1 : 0).join(";");
    if (plans.has(key)) continue;
    plans.add(key);
    if (tris.some(([a, b, c]) => {
      const p = ownFlat[a]!;
      const q = ownFlat[b]!;
      const r = ownFlat[c]!;
      return orient2d(p.x, p.y, q.x, q.y, r.x, r.y) <= 0;
    })) continue;
    const admitted = planFormIntervals(ownFlat, positions, tris, boundary);
    if (!best || admitted.size > best.admitted.size) best = { tris, admitted };
    if (admitted.size === eligible) break;
  }
  if (!best || !best.admitted.size) return rejected();
  const { tris, admitted } = best;
  const base: IModelForm[] = [];
  const edges = new Set<number>();
  const edge = (a: number, b: number): number => a * ownFlat.length + b;
  for (const tri of tris) {
    const cell = prismCell(tri.map((i) => ownFlat[i]!), ownDepth);
    if (!cell) return rejected();
    base.push(cell);
    tri.forEach((a, i) => edges.add(edge(a, tri[(i + 1) % 3]!)));
  }
  // A shared diagonal contributes two cap edges, never a pair of internal walls.
  const sides = tris.map((tri) => tri.map((a, i) => !edges.has(edge(tri[(i + 1) % 3]!, a))));
  const drawings = new Map<ICandidate, readonly IModelForm[]>();
  const shapes = entries.map(({ row, name, candidate }) => {
    if (!candidate || !admitted.has(row)) return { name, forms: [] };
    let forms = drawings.get(candidate);
    if (!forms) {
      forms = base.map((cell, i) => ({
        ...cell, sections: triangleSections(candidate.flat, tris[i]!, candidate.depth),
      }));
      drawings.set(candidate, forms);
    }
    return { name, forms };
  });
  return formedForms(base, shapes, tell, sides);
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
