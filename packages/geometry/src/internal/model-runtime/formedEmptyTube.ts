import type {
  IAutoMovieModelShapeTube,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { radialDirections } from "../model-form/radialDirections";
import { roundSegments } from "../model-form/roundSegments";
import { roundTube } from "../model-form/roundTube";

/**
 * Build morph-target sector sections for a formed hollow tube whose terminal row
 * collapses cleanly onto its positive inner core (`inner === outer > 0`), without
 * admitting zero-volume tubes as standalone ordinary solids (#7995).
 *
 * Returns `null` whenever the target has no collapsed positive-core band (so normal
 * `radialForms` builds it) or whenever any wall, ordering, arc, segment or topology
 * check fails (so normal diagnostics reject it).
 */
export function formedEmptyTube(
  own: IAutoMovieModelShapeTube,
  ownForms: readonly IModelForm[],
  target: IAutoMovieModelShapeTube,
): readonly IModelForm[] | null {
  if (own.stations.length < 2 || target.stations.length < 2 || ownForms.length === 0)
    return null;
  if (!hasValidIncreasingStations(own.stations) || !hasValidIncreasingStations(target.stations))
    return null;

  const ownAround: number = own.arc ? own.arc.to - own.arc.from : 360;
  const ownStart: number = own.arc?.from ?? 0;
  const targetAround: number = target.arc ? target.arc.to - target.arc.from : 360;
  const targetStart: number = target.arc?.from ?? 0;
  if (
    Boolean(own.arc) !== Boolean(target.arc) ||
    ownAround !== targetAround ||
    ownStart !== targetStart ||
    ownAround <= 0 ||
    ownAround > 360
  )
    return null;
  if ((own.radii ?? "vertex") !== (target.radii ?? "vertex")) return null;

  const ownSegments: number = resolveTubeSegments(own, ownAround, ownStart);
  const targetSegments: number = resolveTubeSegments(target, targetAround, targetStart);
  if (ownSegments < 3 || targetSegments !== ownSegments) return null;

  let ownStations: readonly Omit<IAutoMovieModelShapeTube.IStation, "round">[];
  let targetStations: readonly Omit<IAutoMovieModelShapeTube.IStation, "round">[];
  try {
    ownStations = roundTube(own.stations);
    targetStations = roundTube(target.stations);
  } catch {
    return null;
  }
  if (ownStations.length !== targetStations.length) return null;

  const directions: IAutoMovieVector2[] = radialDirections(
    ownSegments,
    own.arc,
    own.radii ?? "vertex",
  );
  const full: boolean = directions.length === ownSegments;
  const sectorCount: number = directions.length - (full ? 0 : 1);

  let hasCollapsedCoreBand: boolean = false;
  for (let i: number = 1; i < targetStations.length; ++i) {
    const ta = targetStations[i - 1]!;
    const tb = targetStations[i]!;
    if (ta.y >= tb.y) return null;
    if (
      ta.inner !== undefined &&
      tb.inner !== undefined &&
      ta.inner > 0 &&
      tb.inner > 0 &&
      ta.outer === ta.inner &&
      tb.outer === tb.inner
    ) {
      hasCollapsedCoreBand = true;
    }
  }
  if (!hasCollapsedCoreBand) return null;

  const result: IModelForm[] = [];
  for (let i: number = 1; i < ownStations.length; ++i) {
    const oa = ownStations[i - 1]!;
    const ob = ownStations[i]!;
    const ta = targetStations[i - 1]!;
    const tb = targetStations[i]!;
    if (oa.y >= ob.y || ta.y >= tb.y) return null;

    if (full && !oa.inner && !ob.inner) {
      // Solid rest band (1 cell): cannot collapse to an empty annulus.
      if (oa.outer <= 0 && ob.outer <= 0) return null;
      if (ta.inner || tb.inner || (ta.outer <= 0 && tb.outer <= 0)) return null;
      const baseForm: IModelForm | undefined = ownForms[result.length];
      if (!baseForm?.sections) return null;
      const rings: IAutoMovieVector3[][] = [ta, tb].map((p) => {
        if (!p.outer) {
          const apex: IAutoMovieVector3 = { x: 0, y: p.y, z: 0 };
          return Array.from({ length: directions.length }, () => apex);
        }
        return directions.map((d) => place(d, p.outer, p.y));
      });
      result.push({
        ...baseForm,
        sections: [
          { centre: { x: 0, y: ta.y, z: 0 }, points: rings[0]! },
          { centre: { x: 0, y: tb.y, z: 0 }, points: rings[1]! },
        ],
      });
      continue;
    }

    const ownInnerA: number = oa.inner ?? 0;
    const ownInnerB: number = ob.inner ?? 0;
    if (oa.outer <= ownInnerA && ob.outer <= ownInnerB) return null;

    const targetInnerA: number = ta.inner ?? 0;
    const targetInnerB: number = tb.inner ?? 0;
    const positiveHollow: boolean =
      (!full || targetInnerA > 0 || targetInnerB > 0) &&
      (ta.outer > targetInnerA || tb.outer > targetInnerB);
    const exactEmptyCore: boolean =
      targetInnerA > 0 &&
      targetInnerB > 0 &&
      ta.outer === targetInnerA &&
      tb.outer === targetInnerB;
    if (!positiveHollow && !exactEmptyCore) return null;

    const profile: readonly IAutoMovieVector2[] = [
      { x: targetInnerA, y: ta.y },
      { x: ta.outer, y: ta.y },
      { x: tb.outer, y: tb.y },
      { x: targetInnerB, y: tb.y },
    ];
    const meridians: readonly (readonly IAutoMovieVector3[])[] = directions.map(
      (d: IAutoMovieVector2): IAutoMovieVector3[] =>
        profile.map((p): IAutoMovieVector3 => place(d, p.x, p.y)),
    );
    const centres: readonly IAutoMovieVector3[] = meridians.map(meanPoint);
    for (let s: number = 0; s < sectorCount; ++s) {
      const baseForm: IModelForm | undefined = ownForms[result.length];
      if (!baseForm?.sections) return null;
      const next: number = (s + 1) % directions.length;
      result.push({
        ...baseForm,
        sections: [
          { centre: centres[s]!, points: meridians[s]! },
          { centre: centres[next]!, points: meridians[next]! },
        ],
      });
    }
  }
  return result.length === ownForms.length ? result : null;
}

function hasValidIncreasingStations(
  stations: readonly IAutoMovieModelShapeTube.IStation[],
): boolean {
  for (let i: number = 0; i < stations.length; ++i) {
    const st: IAutoMovieModelShapeTube.IStation = stations[i]!;
    const inner: number = st.inner ?? 0;
    if (
      !(Math.abs(st.y) < Infinity) ||
      !(Math.abs(st.outer) < Infinity) ||
      !(Math.abs(inner) < Infinity) ||
      inner < 0 ||
      st.outer < inner
    )
      return false;
    if (i > 0 && stations[i - 1]!.y >= st.y) return false;
  }
  return true;
}

function resolveTubeSegments(
  shape: IAutoMovieModelShapeTube,
  around: number,
  start: number,
): number {
  if (shape.segments !== undefined) return shape.segments;
  let maxOuter: number = 0;
  for (const st of shape.stations) {
    if (st.outer > maxOuter) maxOuter = st.outer;
  }
  return roundSegments(maxOuter, around, { from: start, touch: shape.radii });
}

function place(
  d: IAutoMovieVector2,
  radius: number,
  y: number,
): IAutoMovieVector3 {
  return { x: d.x * radius, y, z: d.y * radius };
}

function meanPoint(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  const p: IAutoMovieVector3 = points[0]!;
  let dx: number = 0;
  let dy: number = 0;
  let dz: number = 0;
  for (let i: number = 1; i < points.length; ++i) {
    const q: IAutoMovieVector3 = points[i]!;
    dx += q.x - p.x;
    dy += q.y - p.y;
    dz += q.z - p.z;
  }
  const share: number = 1 / points.length;
  return { x: p.x + dx * share, y: p.y + dy * share, z: p.z + dz * share };
}
