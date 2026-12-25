import type {
  IAutoMovieModelShape,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { orient2d } from "../binary64/orient2d";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { outlinePoints } from "../model-form/outlinePoints";
import { prismCell } from "../model-form/prismCell";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { formedForms } from "./formedForms";

/**
 * Morph a flat-depth extrusion across forming rows that share the same outline
 * ring lengths by picking one shared 2D triangulation across all rows.
 *
 * Returns `null` when every matching row is a strictly convex simple polygon
 * with the same winding (where single-cell `prismCell.sections` already match
 * corner-for-corner) or when no shared triangulation exists.
 */
export function formedExtrusion(
  own: IAutoMovieModelShapeExtrusion,
  rows: readonly {
    readonly row: number;
    readonly name: string;
    readonly shape: IAutoMovieModelShape;
  }[],
  attempt: <T>(row: number, run: () => T) => T | undefined,
  tell: (name: string, reason: string) => void,
): readonly IModelForm[] | null {
  if (rows.length === 0 || own.course || !(own.depth !== undefined && own.depth > 0))
    return null;
  const ownOuter: IAutoMovieVector2[] = outlinePoints(own.outer);
  const ownHoles: IAutoMovieVector2[][] = (own.holes ?? []).map(outlinePoints);
  const ownDepth: number = own.depth;
  const ownFlat: IAutoMovieVector2[] = [...ownOuter, ...ownHoles.flat()];

  const entries: {
    readonly name: string;
    readonly candidate: ICandidate | null;
  }[] = [];
  for (const { row, name, shape } of rows) {
    if (
      shape.type !== "extrusion" ||
      shape.course ||
      !(shape.depth !== undefined && shape.depth > 0)
    ) {
      entries.push({ name, candidate: null });
      continue;
    }
    const read = attempt(row, (): ICandidate => {
      const outer: IAutoMovieVector2[] = outlinePoints(shape.outer);
      const holes: IAutoMovieVector2[][] = (shape.holes ?? []).map(outlinePoints);
      return {
        outer,
        holes,
        flat: [...outer, ...holes.flat()],
        depth: shape.depth!,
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
    entries.push({ name, candidate: sameRings ? read : null });
  }

  const matching: ICandidate[] = entries
    .map((entry) => entry.candidate)
    .filter((candidate): candidate is ICandidate => candidate !== null);
  if (matching.length === 0) return null;

  const ownCandidate: ICandidate = {
    outer: ownOuter,
    holes: ownHoles,
    flat: ownFlat,
    depth: ownDepth,
  };
  const allCandidates: readonly ICandidate[] = [ownCandidate, ...matching];

  // Strictly convex simple polygons with no collinear corners keep their single
  // `prismCell` with exact 1-to-1 `sections` correspondence.
  if (ownHoles.length === 0) {
    const ownSign: number = strictConvexSign(ownOuter, ownDepth);
    if (
      ownSign !== 0 &&
      matching.every((c: ICandidate): boolean => strictConvexSign(c.outer, c.depth) === ownSign)
    )
      return null;
  }

  let best: {
    readonly tris: readonly Triangle[];
    readonly flipped: number;
    readonly flat: number;
  } | null = null;
  for (const candidate of allCandidates) {
    const region = triangulateRegion(candidate.outer, candidate.holes, "extrusion");
    if (!region.success) continue;
    const { triangles, sourceIndices } = region.value;
    const tris: Triangle[] = [];
    let validOnOwn: boolean = true;
    for (let t: number = 0; t < triangles.length; t += 3) {
      const a: number = sourceIndices[triangles[t]!]!;
      const b: number = sourceIndices[triangles[t + 1]!]!;
      const c: number = sourceIndices[triangles[t + 2]!]!;
      const pa: IAutoMovieVector2 = ownFlat[a]!;
      const pb: IAutoMovieVector2 = ownFlat[b]!;
      const pc: IAutoMovieVector2 = ownFlat[c]!;
      if (orient2d(pa.x, pa.y, pb.x, pb.y, pc.x, pc.y) < 0) {
        validOnOwn = false;
        break;
      }
      tris.push([a, b, c]);
    }
    if (!validOnOwn || tris.length === 0) continue;
    let flipped: number = 0;
    let flat: number = 0;
    for (const check of allCandidates) {
      for (const [a, b, c] of tris) {
        const pa: IAutoMovieVector2 = check.flat[a]!;
        const pb: IAutoMovieVector2 = check.flat[b]!;
        const pc: IAutoMovieVector2 = check.flat[c]!;
        const sign: number = orient2d(pa.x, pa.y, pb.x, pb.y, pc.x, pc.y);
        if (sign < 0) ++flipped;
        else if (sign === 0) ++flat;
      }
    }
    if (
      best === null ||
      flipped < best.flipped ||
      (flipped === best.flipped && flat < best.flat)
    )
      best = { tris, flipped, flat };
    if (best.flipped === 0 && best.flat === 0) break;
  }
  if (best === null) return null;

  const kept: { readonly cell: IModelForm; readonly tri: Triangle }[] = [];
  for (const tri of best.tris) {
    const [a, b, c] = tri;
    const cell: IModelForm | null = prismCell(
      [ownFlat[a]!, ownFlat[b]!, ownFlat[c]!],
      ownDepth,
    );
    if (cell !== null) kept.push({ cell, tri });
  }
  if (kept.length === 0) return null;

  const ownForms: readonly IModelForm[] = kept.map(({ cell }) => cell);
  const shapes = entries.map(({ name, candidate }) => ({
    name,
    forms:
      candidate === null
        ? []
        : kept.map(
            ({ cell, tri }): IModelForm => ({
              ...cell,
              sections: triangleSections(candidate.flat, tri, candidate.depth),
            }),
          ),
  }));
  return formedForms(ownForms, shapes, tell);
}

interface ICandidate {
  readonly outer: readonly IAutoMovieVector2[];
  readonly holes: readonly (readonly IAutoMovieVector2[])[];
  readonly flat: readonly IAutoMovieVector2[];
  readonly depth: number;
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
