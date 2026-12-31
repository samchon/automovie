import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ISampledKeyedChain } from "../keyed-segments/ISampledKeyedChain";
import { resolveKeyedPaintZones } from "../keyed-segments/resolveKeyedPaintZones";
import { sampleKeyedChain } from "../keyed-segments/sampleKeyedChain";
import type { ICoursedSections } from "./ICoursedSections";
import type { IModelForm } from "./IModelForm";

type Face = Omit<IModelForm.IFaceGroup, "start" | "count">;

/** Sample each named boundary once and carry its edges through ring reversal and convex cuts. */
export function prepareCourseFaces(
  shape: Pick<IAutoMovieModelShapeExtrusion, "outer" | "holes" | "keyedOuter" | "keyedHoles" | "paintZones">,
  ring: (items: typeof shape.outer) => IAutoMovieVector2[],
  tell?: (field: string, reason: string) => void,
): {
  outer: IAutoMovieVector2[];
  holes: readonly (readonly IAutoMovieVector2[])[];
  bind: (sources: readonly number[]) => ICoursedSections.Bind;
} | undefined {
  if (!shape.keyedOuter && !shape.keyedHoles?.length) {
    if (shape.paintZones?.length)
      tell?.("paintZones", "Paint zones require keyed segment identities");
    return undefined;
  }
  const rim = shape.keyedOuter && sampleKeyedChain(shape.keyedOuter, ["keyedOuter"]);
  const bores = (shape.keyedHoles ?? []).map((hole, i) => sampleKeyedChain(hole, ["keyedHoles", i]));
  const outer = rim ? [...rim.points] : ring(shape.outer);
  const holes = shape.keyedHoles ? bores.map((hole) => hole.points) : (shape.holes ?? []).map(ring);
  const chains = rim ? [rim, ...bores] : bores;
  const byKey = new Map<string, ISampledKeyedChain["segments"][number]>();
  const ambiguous = new Set<string>();
  for (const chain of chains) {
    for (const fault of chain.faults)
      tell?.(chain === rim ? "keyedOuter" : "keyedHoles", fault.message);
    for (const [key, segment] of chain.byKey) {
      if (byKey.has(key)) {
        ambiguous.add(key);
        tell?.("keyedHoles", `Segment key "${key}" belongs to more than one outline`);
      }
      byKey.set(key, segment);
    }
  }
  for (const key of ambiguous) byKey.delete(key);
  const resolved = resolveKeyedPaintZones({ ...chains[0]!, byKey }, shape.paintZones ?? []);
  for (const fault of resolved.faults) tell?.("paintZones", fault.message);
  const zones = new Map(resolved.zones.map((zone) => [zone.segment, zone]));

  // Authored source vertices and segment ordinals both run outer first, then holes.
  const sides = new Map<string, Face>();
  let base: number = rim ? 0 : outer.length;
  let ordinal: number = 0;
  for (const chain of chains) {
    let corner: number = 0;
    for (const segment of chain.segments) {
      const zone = zones.get(segment.key);
      const face: Face = {
        face: segment.key,
        segmentIndex: ordinal + segment.index,
        ...(zone && { zoneId: zone.id }),
        ...(zone?.color !== undefined && { color: zone.color }),
        ...(zone?.material !== undefined && { material: zone.material }),
      };
      for (let i: number = 1; i < segment.points.length; ++i) {
        const next: number = (corner + 1) % chain.points.length;
        if (!ambiguous.has(segment.key))
          sides.set(edge(base + corner, base + next), face);
        corner = next;
      }
    }
    base += chain.points.length;
    ordinal += chain.segments.length;
  }
  return {
    outer,
    holes,
    bind: (sources) => (before, after, back, front, forms, first) => {
      const count: number = before.points.length;
      const corners = new Map<string, number>();
      for (const [i, p] of before.points.entries()) corners.set(`${p.x},${p.y},${p.z}`, i);
      for (const [i, p] of after.points.entries()) corners.set(`${p.x},${p.y},${p.z}`, count + i);
      for (let i: number = first; i < forms.length; ++i) {
        const form = forms[i]!;
        if (form.geometry.type !== "mesh") continue;
        const { indices, positions } = form.geometry.mesh;
        if (!indices) continue;
        const corner = (index: number): number => {
          const at: number = 3 * index;
          return corners.get(`${positions[at]},${positions[at + 1]},${positions[at + 2]}`) ?? -1;
        };
        const faceGroups: IModelForm.IFaceGroup[] = [];
        for (let start: number = 0; start < indices.length; start += 3) {
          const a: number = corner(indices[start]!);
          const b: number = corner(indices[start + 1]!);
          const c: number = corner(indices[start + 2]!);
          if (a < 0 || b < 0 || c < 0) continue;
          let face: Face | undefined;
          if (Math.max(a, b, c) < count) {
            if (back) face = { face: "back" };
          } else if (Math.min(a, b, c) >= count) {
            if (front) face = { face: "front" };
          } else {
            // A boundary triangle spans two corners of one edge. A cut across a
            // prism spans three corners or an edge absent from the authored rings.
            const u = sources[a % count];
            const v = sources[b % count];
            const w = sources[c % count];
            if (u !== undefined && v !== undefined && w !== undefined &&
              (u === v || v === w || w === u))
              face = sides.get(edge(u, u === v ? w : v));
          }
          if (face) faceGroups.push({ ...face, start, count: 3 });
        }
        if (faceGroups.length) forms[i] = { ...form, faceGroups };
      }
    },
  };
}

function edge(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}
