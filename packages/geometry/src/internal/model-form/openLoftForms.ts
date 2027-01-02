import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import {
  add,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { convexRing } from "./convexRing";
import { stretchForms } from "./stretchForms";

/**
 * The convex cells of a loft with holes or with a recess in one of its sections, or `null`
 * where every section is convex and the hull of two neighbours holds no more than the loft.
 *
 * All sections share one set of triangles. The triangles of a section are taken that turn one
 * way through every stretch. Where no section is simple, a section that crosses itself or a
 * hole is parted by the even-odd rule and told. Where those of none turn one way, the
 * stretches that pass through themselves are told.
 */
export function openLoftForms(
  outer: readonly (readonly IAutoMovieVector3[])[],
  holes: readonly (readonly (readonly IAutoMovieVector3[])[])[],
  tell: (field: string, reason: string) => void,
  moments: boolean = true,
): IModelForm[] | null {
  const flat = outer.map(sectionPlane);
  if (
    !holes.length &&
    outer.every((row, i) => !flat[i] || convexRing(row.map(flat[i]!.project), flat[i]!.within))
  ) {
    // Two convex hulls on one side of their common face overlap in a
    // volume. Test in that face's frame, independent of winding or axis.
    for (let i = 1; i + 1 < outer.length; ++i) {
      const plane = flat[i];
      if (!plane) continue;
      const { normal, within } = plane;
      const origin = outer[i]![0]!;
      const height = (p: IAutoMovieVector3): number => dot(normal, subtract(p, origin));
      const before = outer[i - 1]!;
      const after = outer[i + 1]!;
      const side = Math.sign(height(before[0]!));
      if (side * height(after[0]!) <= within) continue;
      const beyond = (p: IAutoMovieVector3): boolean => side * height(p) > within;
      if (before.every(beyond) && after.every(beyond) &&
        outer[i]!.every((point) => Math.abs(height(point)) <= within))
        tell("outer", `The loft turns back at section ${i}. The two neighbouring stretches overlap.`);
    }
    return null;
  }
  const sections: readonly (readonly IAutoMovieVector3[])[] = outer.map((
    row,
    i,
  ) =>
    [...row, ...holes.flatMap((rows) => rows[i]!)]);
  let best: {
    readonly forms: readonly IModelForm[];
    readonly crossed: readonly number[];
    readonly defect?: { readonly field: string; readonly reason: string };
  } | undefined;
  let failure: FormFailure | undefined;
  for (const [i, section] of flat.entries()) {
    if (!section) continue;
    const plane = section.project;
    const region = triangulateRegion(
      outer[i]!.map(plane),
      holes.map((rows) => rows[i]!.map(plane)),
      `section ${i} of the loft`,
    );
    if (!region.success) {
      failure ??= new FormFailure("model.loft", region.errors);
      continue;
    }
    const { triangles, sourceIndices } = region.value;
    const faces: number[][] = Array.from(
      { length: triangles.length / 3 },
      (_, k) =>
        triangles.slice(3 * k, 3 * k + 3).map(
          (corner) => sourceIndices[corner]!,
        ),
    );
    const crossed: number[] = [];
    const forms: IModelForm[] = [];
    let abandoned: boolean = false;
    const countOnly: boolean = best !== undefined;
    for (let k: number = 1; k < sections.length; ++k) {
      const stretch = stretchForms(sections[k - 1]!, sections[k]!, faces, countOnly, moments);
      if (stretch.crossed) {
        crossed.push(k);
        // A later attempt wins only with strictly fewer crossings; stop once tied.
        if (best && crossed.length >= best.crossed.length) {
          abandoned = true;
          break;
        }
      }
      if (!countOnly) forms.push(...stretch.forms);
    }
    if (!abandoned && (!best || crossed.length < best.crossed.length)) {
      if (countOnly) {
        for (let k: number = 1; k < sections.length; ++k)
          forms.push(...stretchForms(sections[k - 1]!, sections[k]!, faces, false, moments).forms);
      }
      best = { forms, crossed };
    }
    if (!abandoned && !crossed.length) break;
  }
  if (!best) {
    for (const [i, section] of flat.entries()) {
      if (!section) continue;
      const plane = section.project;
      const flatOuter: IAutoMovieVector2[] = outer[i]!.map(plane);
      const flatHoles: IAutoMovieVector2[][] = holes.map((rows) =>
        rows[i]!.map(plane),
      );
      const parted = triangulatePlanarParts(
        flatOuter,
        flatHoles,
        `section ${i} of the loft`,
      );
      if (!parted.value.length) continue;
      const loops: readonly (readonly IAutoMovieVector2[])[] = [
        flatOuter,
        ...flatHoles,
      ];
      const edges: readonly IEdgeRef[] = collectEdges(loops);
      const flatCorners: readonly IAutoMovieVector2[] = loops.flat();
      const merged: IAutoMovieVector2[] = [];
      const faces: number[][] = [];
      for (const { points, triangles } of parted.value) {
        const base: number = merged.length;
        merged.push(...points);
        for (let k: number = 0; k < triangles.length; k += 3)
          faces.push([base + triangles[k]!, base + triangles[k + 1]!, base + triangles[k + 2]!]);
      }
      const refs: readonly ICornerRef[] = merged.map((point) =>
        locateOnEdges(point, flatCorners, edges),
      );
      const lifted: readonly (readonly IAutoMovieVector3[])[] = sections.map(
        (row) =>
          refs.map(({ a, b, t }) =>
            t === 0
              ? row[a]!
              : add(row[a]!, scale(subtract(row[b]!, row[a]!), t)),
          ),
      );
      const crossed: number[] = [];
      const forms: IModelForm[] = [];
      let abandoned: boolean = false;
      const countOnly: boolean = best !== undefined;
      for (let k: number = 1; k < lifted.length; ++k) {
        const stretch = stretchForms(lifted[k - 1]!, lifted[k]!, faces, countOnly, moments);
        if (stretch.crossed) {
          crossed.push(k);
          if (best && crossed.length >= best.crossed.length) {
            abandoned = true;
            break;
          }
        }
        if (!countOnly) forms.push(...stretch.forms);
      }
      if (abandoned) continue;
      const defect = parted.success
        ? undefined
        : {
            field: parted.errors[0]!.path.includes("holes") ? "holes" : "outer",
            reason: parted.errors[0]!.reason,
          };
      if (!best || crossed.length < best.crossed.length) {
        if (countOnly) {
          for (let k: number = 1; k < lifted.length; ++k)
            forms.push(...stretchForms(lifted[k - 1]!, lifted[k]!, faces, false, moments).forms);
        }
        best = { forms, crossed, ...(defect ? { defect } : {}) };
      }
      if (!crossed.length) break;
    }
  }
  if (!best)
    throw failure ??
    new RangeError("Every section of the loft is flat");
  if (best.defect) tell(best.defect.field, best.defect.reason);
  for (const row of best.crossed)
    tell("outer", `The loft passes through itself between sections ${row - 1} and ${row}`);
  if (!best.forms.length) {
    tell("outer", "The loft has no volume");
    return [];
  }
  return [...best.forms];
}

interface IEdgeRef {
  readonly a: number;
  readonly b: number;
}

interface ICornerRef {
  readonly a: number;
  readonly b: number;
  readonly t: number;
}

function collectEdges(
  loops: readonly (readonly IAutoMovieVector2[])[],
): IEdgeRef[] {
  const result: IEdgeRef[] = [];
  let base: number = 0;
  for (const loop of loops) {
    for (let i: number = 0; i < loop.length; ++i)
      result.push({ a: base + i, b: base + ((i + 1) % loop.length) });
    base += loop.length;
  }
  return result;
}

/** Express a parted 2D vertex along its nearest original section edge for lifting to other sections. */
function locateOnEdges(
  point: IAutoMovieVector2,
  corners: readonly IAutoMovieVector2[],
  edges: readonly IEdgeRef[],
): ICornerRef {
  let bestDist2: number = Infinity;
  let bestRef: ICornerRef = { a: 0, b: 0, t: 0 };
  for (const { a, b } of edges) {
    const pa: IAutoMovieVector2 = corners[a]!;
    const pb: IAutoMovieVector2 = corners[b]!;
    const dx: number = pb.x - pa.x;
    const dy: number = pb.y - pa.y;
    const len2: number = dx * dx + dy * dy;
    const t: number = len2 === 0
      ? 0
      : Math.min(
          1,
          Math.max(0, ((point.x - pa.x) * dx + (point.y - pa.y) * dy) / len2),
        );
    const px: number = pa.x + t * dx - point.x;
    const py: number = pa.y + t * dy - point.y;
    const d2: number = px * px + py * py;
    if (d2 < bestDist2) {
      bestDist2 = d2;
      bestRef = { a, b, t };
    }
  }
  return bestRef;
}

/** Read points in the plane of a section, or `null` where it encloses no area. */
function sectionPlane(
  row: readonly IAutoMovieVector3[],
): {
  normal: IAutoMovieVector3;
  within: number;
  project: (point: IAutoMovieVector3) => IAutoMovieVector2;
} | null {
  const origin: IAutoMovieVector3 = row[0]!;
  let area: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let wide: IAutoMovieVector3 = area;
  let greatest = 0;
  for (const [i, point] of row.entries()) {
    greatest = Math.max(greatest, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
    const arm: IAutoMovieVector3 = subtract(point, origin);
    area = add(area, cross(arm, subtract(row[(i + 1) % row.length]!, origin)));
    if (length(arm) > length(wide)) wide = arm;
  }
  // Oppositely wound lobes can cancel even when the section spans a plane.
  if (length(area) === 0)
    for (const point of row) {
      const candidate: IAutoMovieVector3 = cross(wide, subtract(point, origin));
      if (length(candidate) > length(area)) area = candidate;
    }
  const normal: IAutoMovieVector3 = normalize(area);
  if (length(normal) <= 0) return null;
  const x: IAutoMovieVector3 = normalize(wide);
  const y: IAutoMovieVector3 = cross(normal, x);
  return {
    normal,
    // The normal, axes and products take some thirty roundings of the greatest coordinate.
    within: 32 * Number.EPSILON * greatest,
    project: (point) => {
      const arm: IAutoMovieVector3 = subtract(point, origin);
      return { x: dot(arm, x), y: dot(arm, y) };
    },
  };
}
