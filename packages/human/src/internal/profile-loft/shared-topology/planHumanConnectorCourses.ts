import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanJoinStrip } from "./IHumanJoinStrip";

type Cell = readonly [number, number, number, number];

interface IBand {
  readonly lines: AutoMovieVector3Tuple[][];
  readonly sites: (readonly number[])[];
}

interface ICourses {
  readonly band: IBand;
  readonly faces: number[];
  readonly intervals: number;
}

/**
 * Give a complete joining strip one longitudinal subdivision.
 *
 * At the reference detail take both halves of a cubic with a midpoint
 * in each. Chord error scales as the square of the interval, so each
 * factor of four in precision needs one more dyadic level. The final
 * patch bound is evaluated on the landed courses. One person's controls
 * cannot change another seam's indices. A branch with no rectangular
 * strip retains its authored saddle.
 */
export function planHumanConnectorCourses(
  bands: ReadonlyMap<string, IBand>,
  fitted: ReadonlySet<readonly number[]>,
  cells: ReadonlyMap<number, Cell>,
  count: number,
  rails: ReadonlyMap<number, string>,
  partners: Int32Array | undefined,
  accuracyMm: number,
  transitions?: ReadonlyMap<number, IHumanJoinStrip>,
): ICourses[] {
  const key = (a: number, b: number): number => Math.min(a, b) * count + Math.max(a, b);
  const edges: Map<number, number[]> = new Map();
  const plans: ICourses[] = [];
  const byEdge: Map<number, ICourses> = new Map();
  const reserved: Set<number> = new Set();
  // A change of resolution owns the full ordered annulus, including
  // the few quads where the original walk happened to advance both rims.
  for (const [start, strip] of transitions ?? []) {
    const end: number = start + strip.first.length + strip.second.length;
    for (let face: number = start; face < end; ++face) reserved.add(face);
  }
  const reference: number = 1000 * HUMAN_SKIN_ACCURACY;
  const transferable = (sites: readonly (readonly number[])[]): boolean =>
    accuracyMm < reference || sites.every((line) => fitted.has(line));
  for (const { sites } of bands.values()) {
    if (!transferable(sites)) continue;
    for (const line of sites)
      for (let j: number = 1; j < line.length; ++j)
        edges.set(key(line[j - 1]!, line[j]!), []);
  }
  if (!edges.size) return plans;
  for (const [face, cell] of cells)
    for (let k: number = 0; k < 4; ++k)
      edges.get(key(cell[k]!, cell[(k + 1) % 4]!))?.push(face);

  // Start from the complete reference grid, including its original
  // non-dyadic stations. Each refinement bisects every previous span.
  let error: number = reference;
  let factor: number = 1;
  while (factor < 16 && error > accuracyMm) {
    factor *= 2;
    error /= 4;
  }
  for (const name of Array.from(bands.keys()).sort()) {
    const band = bands.get(name)!;
    const { sites } = band;
    const segments: number = sites[0]!.length - 1;
    if (segments < 1 || !transferable(sites) || !sites.every((line) => line.length === segments + 1)) continue;
    const base: number = sites.every((line) => fitted.has(line)) ? Math.ceil(4 / segments) : 1;
    const intervals: number = segments * base * factor;
    if (intervals === segments) continue;
    const faces: number[] = [];
    const strip: Set<number> = new Set();
    for (const ids of sites) {
      for (let j: number = 1; j <= segments; ++j) {
        const edge: number = key(ids[j - 1]!, ids[j]!);
        const incident = edges.get(edge);
        if (rails.has(edge) || incident?.length !== 2) continue;
        strip.add(edge);
      }
    }
    if (strip.size !== segments * sites.length) continue;
    // Every panel has to join successive meridians on the same course.
    // Identify it through its two opposite edges, independent of winding.
    for (let i: number = 0; i < sites.length; ++i) {
      const a = sites[i]!, b = sites[(i + 1) % sites.length]!;
      for (let j: number = 1; j <= segments; ++j) {
        const left = edges.get(key(a[j - 1]!, a[j]!))!;
        const right = edges.get(key(b[j - 1]!, b[j]!))!;
        const face: number | undefined = left.find((f) => right.includes(f));
        if (face === undefined || reserved.has(face)) continue;
        const cell: Cell = cells.get(face)!;
        const at: number = cell.indexOf(a[j - 1]!);
        if (at >= 0 && cell[(at + 2) % 4] === b[j]) faces.push(face);
      }
    }
    if (new Set(faces).size !== segments * sites.length) continue;
    for (const face of faces) reserved.add(face);
    const plan: ICourses = { band, faces, intervals };
    plans.push(plan);
    for (const e of strip) byEdge.set(e, plan);
  }
  if (!partners) return plans;
  const paired: ICourses[] = [];
  for (const plan of plans) {
    const { band } = plan;
    const first = band.sites[0]!;
    const other = byEdge.get(key(partners[first[0]!]!, partners[first[1]!]!));
    if (!other || other.band.sites[0]!.length !== first.length) continue;
    if (!band.sites.every((line) => line.every((id, j) => j === 0 ||
        byEdge.get(key(partners[line[j - 1]!]!, partners[id]!)) === other))) continue;
    const intervals: number = Math.max(plan.intervals, other.intervals);
    if (intervals + 1 > first.length) paired.push({ ...plan, intervals });
  }
  return paired;
}
