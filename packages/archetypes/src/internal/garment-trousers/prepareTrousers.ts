import { AutoMovieCoreGarmentSeams } from "@automovie/core";
import type {
  IAutoMovieError,
  IAutoMovieGarmentStitch,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
  IAutoMovieVector2 as Point,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { ITrouserStation } from "./ITrouserStation";
import { draftTrousers } from "./draftTrousers";
import { fitTrousers } from "./fitTrousers";
import { trouserError } from "./trouserError";

/**
 * Retain the compiler's seam equivalences and rim cycles, replacing the
 * interior tessellation by aligned sections through the fork and knees.
 * Each triangle contributes one third of its flat mass to each corner.
 */
export function prepareTrousers(p: Trousers.IParams): IAutoMovieResult<Trousers.IPrepared, IAutoMovieError, null> {
  const draft: ReturnType<typeof draftTrousers> = draftTrousers(p);
  if (!draft.success) return draft;
  const { quarters, pattern, seams } = draft.value;
  const density: number = p.density ?? 1;
  const sewn: ReturnType<typeof AutoMovieCoreGarmentSeams.compile> = AutoMovieCoreGarmentSeams.compile(pattern, seams, density);
  if (!sewn.success) return sewn;
  const source: IAutoMovieGarmentTopology = sewn.value;
  const flat: Point[] = [];
  const panels: string[] = [];
  const particles: number[] = [];
  const indices: number[] = [];
  const masses: number[] = [];
  const stations: ITrouserStation[] = [];
  const drawn: Map<number, number> = new Map();
  const physical: Map<number, number> = new Map();
  const n: number = p.segments;
  const seatRadius: number = (p.seat + p.seatEase) / (2 * Math.PI);
  const commonRadius: number =
    (p.left.thigh + p.left.ease + p.right.thigh + p.right.ease) / (4 * Math.PI);
  const waistRadius: number = p.waist / (2 * Math.PI);
  function triangle(a: number, b: number, c: number): void {
    const u: Point = flat[a]!;
    const v: Point = flat[b]!;
    const w: Point = flat[c]!;
    const share: number = density * ((v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x)) / 6;
    indices.push(a, b, c);
    for (const draw of [a, b, c]) {
      const id: number = particles[draw]!;
      masses[id] = masses[id]! + share;
    }
  }
  for (const { id, side, face, rows } of quarters) {
    const sign: number = side === "left" ? 1 : -1;
    const leg: Trousers.ILeg = p[side];
    const radius: number = (leg.thigh + leg.ease) / (2 * Math.PI);
    // The apothem is the nearest point on each chord to the leg axis.
    if (!(radius * Math.cos(Math.PI / (2 * n)) > leg.thigh / (2 * Math.PI)))
      return { success: false, value: null, errors: [trouserError(side + ".ease", leg.ease, "Increase ease or resolution to clear the thigh between vertices.")] };
    const hem = rows.at(-1)!;
    const tip: number = hem[0]!.x;
    const width: number = Math.abs(hem[n]!.x - tip);
    const commonWidth: number = (p.seat + p.seatEase) / 4 + Math.abs(tip);
    const chart: Map<string, number> = new Map();
    for (const [draw, point] of source.flat.entries())
      if (source.panels[draw] === id) chart.set(`${point.x},${point.y}`, draw);
    for (const [j, row] of rows.entries()) {
      const r: number = j < 2 ? waistRadius : seatRadius;
      // A cubic with horizontal end tangents keeps the adjoining seat
      // and leg from changing the first derivative at the fork.
      const height: number = row[0]!.y;
      const t: number = Math.min(1, Math.max(0, 1 - height / (p.rise - p.depth)));
      const blend: number = t * t * (3 - 2 * t);
      // The four panels have one centre rise on each face. Apply the
      // common seam displacement at the inside, fading to zero at the side.
      const distance: number = Math.abs(row[0]!.x - tip);
      const inner: number = turn(distance, width, radius);
      const shared: number = commonRadius * Math.sin(turn(distance, commonWidth, commonRadius));
      const shiftX: number = 1 - Math.cos(inner);
      const shiftZ: number = shared - radius * Math.sin(inner);
      for (const [i, point] of row.entries()) {
        const edge: boolean = j === 0 || j === rows.length - 1 || i === 0 || i === n;
        const original: number | undefined = edge ? chart.get(`${point.x},${point.y}`) : undefined;
        if (edge && original === undefined)
          return { success: false, value: null, errors: [trouserError(id, point, "The sewn panel lost a section endpoint.")] };
        const draw: number = flat.length;
        if (original !== undefined) drawn.set(original, draw);
        const old: number | undefined = original === undefined ? undefined : source.particles[original];
        let particle: number | undefined = old === undefined ? undefined : physical.get(old);
        if (particle === undefined) {
          particle = stations.length;
          if (old !== undefined) physical.set(old, particle);
          const angle: number = Math.PI * i / n;
          // The rise ends horizontally. Its last chart interval widens
          // by O(1/n) but drops only O(1/n²). Following the column index
          // there would create O(n) shear. Use the material abscissa.
          const arc: number = height < 0 ? angle : turn(Math.abs(point.x - tip), width, radius);
          const share: number = 1 - i / n;
          stations.push({
            side, height: point.y, blend,
            seatX: sign * r * Math.sin(angle / 2),
            seatZ: i === n ? 0 : face * r * Math.cos(angle / 2),
            legX: -sign * radius * (i === 0 ? 1 : Math.cos(arc) + share * shiftX),
            legZ: i === n ? 0 : face * (i === 0 ? shared : radius * Math.sin(arc) + share * shiftZ),
          });
          masses.push(0);
        }
        flat.push(point);
        panels.push(id);
        particles.push(particle);
        if (j && i) {
          const a: number = draw - n - 2;
          const b: number = draw - 1;
          if (sign * face > 0) {
            triangle(a, b, draw);
            triangle(a, draw, a + 1);
          } else {
            triangle(a, draw, b);
            triangle(a, a + 1, draw);
          }
        }
      }
    }
  }
  if (!masses.every((v: number): boolean => Number.isFinite(v) && v > 0))
    return { success: false, value: null, errors: [trouserError("pattern", pattern, "The flat panels need positive particle areas.")] };
  if (source.seams.some((s) => [...s.a, ...s.b].some((i: number): boolean => !drawn.has(i))) ||
      source.rims.some((r) => r.particles.some((i: number): boolean => !physical.has(i))))
    return { success: false, value: null, errors: [trouserError("pattern", pattern, "A seam station has no corresponding section.")] };
  const remap = (i: number): number => drawn.get(i)!;
  const topology: IAutoMovieGarmentTopology = {
    flat, panels, particles, indices, masses,
    seams: source.seams.map((s: IAutoMovieGarmentStitch): IAutoMovieGarmentStitch =>
      ({ ...s, a: s.a.map(remap), b: s.b.map(remap) })),
    rims: source.rims.map((rim) => ({ ...rim, particles: rim.particles.map((i: number): number => physical.get(i)!) })),
  };
  return { success: true, value: {
    topology, pattern, seams,
    fit: (pose) => fitTrousers(p, stations, pose),
    sections(side): Trousers.ISections {
      const ring: number[] = [];
      const shin: number[] = [];
      for (const [i, station] of stations.entries()) {
        if (station.side !== side) continue;
        if (-station.height === p[side].knee) ring.push(i);
        else if (-station.height > p[side].knee) shin.push(i);
      }
      return { ring, shin };
    },
  } };
}

/**
 * Map a quarter's flat width to a semicircle. The Hermite correction
 * preserves both endpoints and the outside tangent. At the shared fork
 * the angular derivative is 1/radius, so a metre of either cut advances
 * one metre around the section even for unequal front and back widths.
 */
function turn(distance: number, width: number, radius: number): number {
  const u: number = distance / width;
  return u * (Math.PI + (width / radius - Math.PI) * (1 - u) ** 2);
}
