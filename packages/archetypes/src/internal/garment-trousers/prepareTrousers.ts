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
import { wearTrousers } from "./wearTrousers";

/**
 * Retain the compiler's seam equivalences and rim cycles, replacing the
 * interior tessellation by aligned sections through the fork and knees.
 * Each triangle contributes one third of its flat mass to each corner.
 */
export function prepareTrousers(
  p: Trousers.IParams,
): IAutoMovieResult<Trousers.IPrepared, IAutoMovieError, null> {
  const draft: ReturnType<typeof draftTrousers> = draftTrousers(p);
  if (!draft.success) return draft;
  const { quarters, pattern, seams, forks } = draft.value;
  const density: number = p.density ?? 1;
  const sewn: ReturnType<typeof AutoMovieCoreGarmentSeams.compile> = AutoMovieCoreGarmentSeams.compile(
    pattern,
    seams,
    density,
  );
  if (!sewn.success) return sewn;
  const source: IAutoMovieGarmentTopology = sewn.value;
  const flat: Point[] = [];
  const panels: string[] = [];
  const particles: number[] = [];
  const indices: number[] = [];
  const masses: number[] = [];
  const stations: ITrouserStation[] = [];
  const stitches: IAutoMovieGarmentStitch[] = [];
  const drawn: Map<number, number> = new Map();
  const physical: Map<number, number> = new Map();
  const n: number = p.segments;
  // A row above a dart apex repeats the dart's material column on both
  // legs. Its sewn span excludes the open run between them.
  const split = (row: readonly Point[]): boolean => row.length === n + 2;
  const span = (row: readonly Point[], dart: number | null = null): number =>
    Math.abs(row.at(-1)!.x - row[0]!.x) -
      (dart !== null && split(row) ? Math.abs(row[dart + 1]!.x - row[dart]!.x) : 0);
  // Each body level is one closed section of the four quarters. Below the
  // fork each leg is the front and back quarter of its own side.
  const girth = (j: number): number => quarters.reduce(
    (sum: number, q): number => sum + span(q.rows[j]!, q.dart),
    0,
  );
  // Every quarter has the same rows above the fork.
  const seat: number = quarters[0]!.seat;
  const seatRadius: number = girth(seat) / (2 * Math.PI);
  const commonRadius: number = (forks.left + forks.right) / (4 * Math.PI);
  const commonSeat: number = girth(seat) / 4;
  function triangle(a: number, b: number, c: number): void {
    const u: Point = flat[a]!;
    const v: Point = flat[b]!;
    const w: Point = flat[c]!;
    const share: number = density * ((v.x -
      u.x) * (w.y -
      u.y) -
      (v.y -
      u.y) * (w.x -
      u.x)) /
      6;
    indices.push(a, b, c);
    for (const draw of [a, b, c]) {
      const id: number = particles[draw]!;
      masses[id] = masses[id]! + share;
    }
  }
  for (const { id, side, face, rows, fork, dart } of quarters) {
    const sign: number = side === "left" ? 1 : -1;
    const leg: Trousers.ILeg = p[side];
    const partner = quarters.find((q) => q.side === side && q.face !== face)!;
    const radius: number = forks[side] / (2 * Math.PI);
    const radii: number[] = rows.map((row, j: number): number =>
      j > fork ? (span(row) + span(partner.rows[j]!)) / (2 * Math.PI) : radius,
    );
    // The apothem is the nearest point on each chord to the leg axis.
    const skin: [number, number, string][] = [[radius, leg.thigh, "thigh"]];
    if (leg.knee < leg.inseam)
      skin.push([radii[fork + 1]!, leg.kneeGirth, "kneeGirth"]);
    for (const [r, measured, key] of skin)
      if (!(r * Math.cos(Math.PI / (2 * n)) > measured / (2 * Math.PI)))
        return { success: false, value: null, errors: [trouserError(`${side}.${key}`, measured, "Increase ease or resolution to clear the leg between vertices.")] };
    const tip: number = rows[fork]![0]!.x;
    const width: number = span(rows[fork]!);
    const commonWidth: number = commonSeat + Math.abs(tip);
    const chart: Map<string, number> = new Map();
    for (const [draw, point] of source.flat.entries())
      if (source.panels[draw] === id) chart.set(`${point.x},${point.y}`, draw);
    // Draws of the previous row by material column, with the left and right
    // leg copies of the dart column.
    let previous: { at: (c: number) => number; left: number; right: number } | null = null;
    // Chart copies of the closed dart legs, from the waist down to the apex.
    const legs: [number, number][] = [];
    for (const [j, row] of rows.entries()) {
      const r: number = j < seat ? girth(j) / (2 * Math.PI) : seatRadius;
      const halves: boolean = dart !== null && split(row);
      const column = (i: number): number => halves && i > dart! ? i - 1 : i;
      const first: number = flat.length;
      const local: number = radii[j]!;
      // A cubic with horizontal end tangents keeps the adjoining seat
      // and leg from changing the first derivative at the fork.
      const height: number = row[0]!.y;
      const t: number = Math.min(
        1,
        Math.max(0, 1 - height / (p.rise - p.depth)),
      );
      const blend: number = t * t * (3 - 2 * t);
      // The four panels have one centre rise on each face. Apply the
      // common seam displacement at the inside, fading to zero at the side.
      const distance: number = Math.abs(row[0]!.x - tip);
      const inner: number = turn(distance, width, radius);
      const shared: number = commonRadius *
        Math.sin(turn(distance, commonWidth, commonRadius));
      const shiftX: number = 1 - Math.cos(inner);
      const shiftZ: number = shared - radius * Math.sin(inner);
      for (const [i, point] of row.entries()) {
        const c: number = column(i);
        const edge: boolean = j === 0 ||
          j === rows.length - 1 ||
          i === 0 ||
          i === row.length - 1;
        const original: number | undefined = edge
          ? chart.get(`${point.x},${point.y}`)
          : undefined;
        if (edge && original === undefined)
          return { success: false, value: null, errors: [trouserError(id, point, "The sewn panel lost a section endpoint.")] };
        const draw: number = flat.length;
        if (original !== undefined) drawn.set(original, draw);
        const old: number | undefined = original === undefined
          ? undefined
          : source.particles[original];
        // The closed dart sews its right leg onto the left leg's particle.
        let particle: number | undefined = halves && i === dart! + 1
          ? particles[draw - 1]!
          : old === undefined
            ? undefined
            : physical.get(old);
        if (particle !== undefined && old !== undefined)
          physical.set(old, particle);
        if (particle === undefined) {
          particle = stations.length;
          if (old !== undefined) physical.set(old, particle);
          const angle: number = Math.PI * c / n;
          // The rise ends horizontally. Its last interval widens by a
          // large part of the tip but drops one row. Following the column
          // index there would shear that strip. Use the material abscissa.
          const arc: number = height < 0
            ? angle
            : turn(Math.abs(point.x - tip), width, radius);
          const share: number = 1 - c / n;
          // Below the fork each leg section has its own finished girth.
          const lower: boolean = height < 0;
          // The open wedge of a split row lies between its two legs.
          const along: number = Math.abs(point.x - row[0]!.x) -
            (halves && i > dart! ? Math.abs(row[dart! + 1]!.x - row[dart!]!.x) : 0);
          stations.push({
            side,
            face,
            row: j,
            height: point.y,
            blend,
            arc: along,
            abscissa: along + distance,
            width: span(row, dart),
            seatX: sign * r * Math.sin(angle / 2),
            seatZ: c === n ? 0 : face * r * Math.cos(angle / 2),
            legX: -sign * (lower ? local * Math.cos(arc) : radius * (c === 0 ? 1 : Math.cos(arc) + share * shiftX)),
            legZ: c === n
              ? 0
              : face * (lower ? local * Math.sin(arc) : c === 0 ? shared : radius * Math.sin(arc) + share * shiftZ),
          });
          masses.push(0);
        }
        flat.push(point);
        panels.push(id);
        particles.push(particle);
      }
      const at = (c: number): number => first +
        (halves && c > dart! ? c + 1 : c);
      const current = {
        at,
        left: at(dart ?? 0),
        right: first + (halves ? dart! + 1 : (dart ?? 0)),
      };
      if (halves) legs.push([current.left, current.right]);
      if (previous !== null) {
        const above = previous;
        // Join material columns c - 1 and c. The dart column takes its left
        // copy as a right end and its right copy as a left end, so no
        // triangle crosses the open wedge.
        for (let c: number = 1; c <= n; ++c) {
          const end = (
            row: typeof current,
            k: number,
            right: boolean,
          ): number =>
            k === dart ? (right ? row.left : row.right) : row.at(k);
          const a: number = end(above, c - 1, false);
          const b: number = end(current, c - 1, false);
          const d: number = end(current, c, true);
          const e: number = end(above, c, true);
          if (sign * face > 0) {
            triangle(a, b, d);
            triangle(a, d, e);
          } else {
            triangle(a, d, b);
            triangle(a, e, d);
          }
        }
        // The folded wedge between the legs loads its sewn leg. Integrate
        // its linear width against the two linear shape functions.
        if (dart !== null) {
          const w = (row: typeof current): number => Math.abs(
            flat[row.right]!.x - flat[row.left]!.x,
          );
          const h: number = Math.abs(
            flat[above.left]!.y - flat[current.left]!.y,
          );
          const [u, v] = [w(above), w(current)];
          masses[particles[above.left]!]! += density * h * (2 * u + v) / 6;
          masses[particles[current.left]!]! += density * h * (u + 2 * v) / 6;
        }
      }
      previous = current;
    }
    if (legs.length) stitches.push({
      id: id + ".dart", a: legs.map(([a]) => a), b: legs.map(([, b]) => b), notches: legs.map(() => null),
    });
  }
  if (!masses.every((v: number): boolean => Number.isFinite(v) && v > 0))
    return { success: false, value: null, errors: [trouserError("pattern", pattern, "The flat panels need positive particle areas.")] };
  if (source.seams.some((s) => [...s.a, ...s.b].some((i: number): boolean => !drawn.has(i))) ||
      source.rims.some((r) => r.particles.some((i: number): boolean => !physical.has(i))))
    return { success: false, value: null, errors: [trouserError("pattern", pattern, "A seam station has no corresponding section.")] };
  const remap = (i: number): number => drawn.get(i)!;
  const topology: IAutoMovieGarmentTopology = {
    flat, panels, particles, indices, masses,
    seams: [...source.seams.map((
      s: IAutoMovieGarmentStitch,
    ): IAutoMovieGarmentStitch =>
      ({ ...s, a: s.a.map(remap), b: s.b.map(remap) })), ...stitches],
    // Both mouth vertices of a closed dart are one particle on the rim.
    rims: source.rims.map((rim) => {
      const ids: number[] = rim.particles.map((i: number): number => physical.get(i)!);
      const keep: boolean[] = ids.map((id: number, i: number): boolean => id !== ids.at(i - 1));
      return { ...rim, names: rim.names.filter((_, i: number): boolean => keep[i]!),
        particles: ids.filter((_, i: number): boolean => keep[i]!) };
    }),
  };
  return { success: true, value: {
    topology, pattern, seams,
    fit: (pose) => fitTrousers(p, stations, forks, pose),
    wear: (input) => wearTrousers(p.rise, stations, topology, pattern, input),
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
