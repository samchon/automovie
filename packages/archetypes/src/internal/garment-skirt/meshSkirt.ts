import { AutoMovieCoreSoftMaxParticles } from "@automovie/core";
import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentStitch,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { skirtError } from "./skirtError";

/**
 * Subdivide the joined banks together. Each quarter has two strips meeting
 * along a dart leg and its continuation below the apex. Chart copies at a
 * stitch share a particle while retaining their distinct rest coordinates.
 */
export function meshSkirt(
  input: Skirt.IDraft,
  quarters: readonly Skirt.IQuarter[],
  pattern: IAutoMovieGarmentPattern,
  seams: readonly IAutoMovieGarmentSeam[],
  joined: IAutoMovieGarmentTopology,
): Skirt.Result<Skirt.ICut> {
  const { spacing, length, hipDrop, density, flare } = input;
  const slope: number = flare / hipDrop;
  const levels: number[] = [
    0,
    length,
    hipDrop,
    ...quarters.map((q: Skirt.IQuarter): number => q.depth),
  ];
  for (const stitch of joined.seams)
    for (const i of stitch.a) {
      const drop: number = -joined.flat[i]!.y;
      // Snap roundoff from the reversed arclength map to the authored station.
      if (
        !levels.some((y: number): boolean => Math.abs(y - drop) <= 16 * Number.EPSILON * length)
      )
        levels.push(drop);
    }
  const stations: number[] = [...new Set(levels)].sort(
    (a: number, b: number): number => a - b,
  );
  const widths: number[] = [];
  for (const [i, q] of quarters.entries()) {
    const inner: number = Math.ceil(q.centre / spacing);
    const outer: number = Math.ceil(
      (q.hip + slope * (length - hipDrop) - q.centre) / spacing,
    );
    if (i % 2 === 0) widths.push(inner, outer);
    else widths.push(outer, inner);
  }
  const columns: number = widths.reduce(
    (a: number, b: number): number => a + b,
    0,
  );
  const divisions: number[] = stations.slice(1).map(
    (y: number, i: number): number => Math.ceil((y - stations[i]!) / spacing),
  );
  const count: number = columns *
    divisions.reduce((
    a: number,
    b: number,
  ): number => a + b, 1);
  if (!Number.isSafeInteger(count) || count > AutoMovieCoreSoftMaxParticles ||
      widths.some((n: number): boolean => n < 1))
    return { success: false, value: null, errors: [skirtError("spacing", spacing,
      "a representable grid within the soft particle budget")] };
  const drops: number[] = [0];
  for (const [i, n] of divisions.entries())
    for (let j: number = 1; j <= n; ++j)
      drops.push(j === n ? stations[i + 1]! :
        stations[i]! + (stations[i + 1]! - stations[i]!) * j / n);

  const flat: IAutoMovieVector2[] = [];
  const panels: string[] = [];
  const particles: number[] = [];
  const indices: number[] = [];
  const masses: number[] = new Array<number>(count).fill(0);
  const angles: number[] = [];
  const circumferences: number[] = [];
  const stride: number = columns + widths.length;
  const ends: number[][] = widths.map((): number[] => []);
  const starts: number[][] = widths.map((): number[] => []);
  let foldArea: number = 0;
  function triangle(a: number, b: number, c: number): void {
    const p: IAutoMovieVector2 = flat[a]!;
    const q: IAutoMovieVector2 = flat[b]!;
    const r: IAutoMovieVector2 = flat[c]!;
    const area: number = ((q.x -
      p.x) * (r.y -
      p.y) -
      (r.x -
      p.x) * (q.y -
      p.y)) /
      2;
    indices.push(a, b, c);
    for (const i of [a, b, c]) masses[particles[i]!]! += area * density / 3;
  }
  for (const [row, drop] of drops.entries()) {
    let column: number = 0;
    let arc: number = 0;
    for (const [s, n] of widths.entries()) {
      const q: Skirt.IQuarter = quarters[s >> 1]!;
      const intake: number = q.hip - flare - q.waist;
      const half: number = intake / 2 * Math.max(0, 1 - drop / q.depth);
      const side: number = q.hip + slope * (drop - hipDrop);
      const outward: boolean = (s & 2) === 0;
      const inner: boolean = outward === (s % 2 === 0);
      const sign: number = outward ? 1 : -1;
      const lo: number = inner ? 0 : q.centre + half;
      const hi: number = inner ? q.centre - half : side;
      starts[s]!.push(flat.length);
      for (let j: number = 0; j <= n; ++j) {
        const i: number = flat.length;
        const u: number = j / n;
        const x: number = sign *
          (outward ? lo + u * (hi - lo) : hi - u * (hi - lo));
        flat.push({ x, y: -drop });
        panels.push(s < 2 || s >= 6 ? "front" : "back");
        particles.push(row * columns + (column + j) % columns);
        if (j < n) angles.push(arc + u * (hi - lo));
        if (row && j) {
          triangle(i - stride - 1, i - 1, i);
          triangle(i - stride - 1, i, i - stride);
        }
      }
      ends[s]!.push(flat.length - 1);
      column += n;
      arc += hi - lo;
      if (s % 2 === 0 && row > 0 && drop <= q.depth) {
        // Integrate the linear width of the retained wedge against the two
        // linear shape functions along its stitched leg (consistent gravity).
        const previous: number = drops[row - 1]!;
        const width: number = intake * (1 - previous / q.depth);
        const h: number = drop - previous;
        const particle: number = row * columns + column;
        masses[particle - columns]! += density * h * (2 * width + 2 * half) / 6;
        masses[particle]! += density * h * (width + 4 * half) / 6;
        foldArea += h * (width + 2 * half) / 2;
      }
    }
    circumferences.push(arc);
    for (let j: number = row * columns; j < angles.length; ++j)
      angles[j]! *= 2 * Math.PI / arc;
  }
  if (!masses.every((m: number): boolean => Number.isFinite(m) && m > 0) ||
      !angles.every(Number.isFinite))
    return { success: false, value: null, errors: [skirtError("density", density,
      "finite positive particle masses and representable dimensions")] };

  const stitches: IAutoMovieGarmentStitch[] = [];
  for (const [i, q] of quarters.entries()) {
    const n: number = drops.indexOf(q.depth) + 1;
    stitches.push({
      id: "dart-" + i,
      a: ends[2 * i]!.slice(0, n),
      b: starts[2 * i + 1]!.slice(0, n),
      notches: new Array<null>(n).fill(null),
    });
  }
  for (const seam of joined.seams) {
    const left: boolean = seam.id === "left";
    const a: number[] = left ? ends[1]! : starts[6]!;
    const b: number[] = left ? starts[2]! : ends[5]!;
    const notches: (string | null)[] = drops.map((y: number): string | null =>
      y === hipDrop ? seam.id + "-hip" : null,
    );
    stitches.push({
      id: seam.id,
      a: left ? a.reverse() : a,
      b: left ? b.reverse() : b,
      notches: left ? notches.reverse() : notches,
    });
  }
  const waist: number[] = Array.from(
    { length: columns },
    (_, i: number): number => columns - 1 - i,
  );
  const hem: number[] = Array.from(
    { length: columns },
    (_, i: number): number => count - columns + i,
  );
  return {
    success: true,
    value: {
      pattern,
      seams,
      drops,
      circumferences,
      angles,
      foldArea,
      density,
      topology: {
        flat,
        panels,
        particles,
        indices,
        masses,
        seams: stitches,
        rims: [
          { names: new Array<string>(columns).fill("waist"), particles: waist },
          { names: new Array<string>(columns).fill("hem"), particles: hem },
        ],
      },
    },
  };
}
