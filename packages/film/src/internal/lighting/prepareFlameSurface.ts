import { AutoMovieGeometryMath, AutoMovieGeometryRandom } from "@automovie/geometry";
import type { IAutoMovieFlameCue, IAutoMovieMesh } from "@automovie/interface";

import type { IFlameSurface } from "./IFlameSurface";
import { flameHeight } from "./flameHeight";

/** Rings between the ends, and corners of a ring: 0.5 % of the radius at most. */
const RINGS: number = 24;
const CORNERS: number = 32;
/** Noise cells over the height, so that a flame shows a few licks at once. */
const CELLS: number = 3;
/** Hertz. A flame of declared size and a glowing disc drift, they do not pulse. */
const DRIFT: number = 2;
// Shares of the height, the radius and the luminance, and the layout of the
// tongues of a fire. No source gives them; they are judged in the picture.
const SWAY: number = 0.1;
const RIPPLE: number = 0.1;
const PULSE: number = 0.25;
const GLOW: number = 0.1;
const OUTER: number = 6;

/**
 * Prepare a flame from its size and seed. The result keeps no state between
 * reads, so that a seek and a split render show the same flame.
 *
 * A flame is a set of tongues. A wick carries one of the declared size. The bed
 * of a fire carries one in the middle, of the height that the heat gives, and
 * lower ones round it that reach the edge of the bed and are drawn inward. The
 * radius of a tongue over its relative height `s` is `s^0.5 (1 − s)^1.2`,
 * scaled to its widest value. A fire pulses at `1.5 / √D` hertz: Cetegen and
 * Ahmed, "Experiments on the periodic instability of buoyant plumes and pool
 * fires", Combustion and Flame 93, 1993, 157–184. The noise rises with the gas,
 * moves the axis by a share that is 0 at the emitter, and has an expected value
 * of 0.
 */
export function prepareFlameSurface(cue: Pick<IAutoMovieFlameCue, "seed" | "size">): IFlameSurface {
  const { size } = cue;
  function seed(...channel: string[]): string {
    return AutoMovieGeometryRandom.deriveSeed(String(cue.seed), "flame", ...channel);
  }
  function noise(...channel: string[]): (x: number) => number {
    const read: (x: number, y: number) => number =
      AutoMovieGeometryRandom.createFractalNoise2(seed(...channel), 3, 0.35);
    return (x: number): number => read(x, 0.5);
  }
  if (size.kind === "ember") {
    const glow: (x: number) => number = noise("glow");
    const area: number = Math.PI * size.radius * size.radius;
    return { rises: false, mean: area, read: (second: number): IFlameSurface.ISample =>
      ({ mesh: disc(size.radius), area, glow: 1 + GLOW * glow(DRIFT * second) }) };
  }

  const draw: (index: number) => number = AutoMovieGeometryRandom.createRandom(seed("layout")).float;
  const height: number = size.kind === "open" ? flameHeight(size.heatRelease, size.diameter) : size.height;
  const rate: number = size.kind === "open" ? 1.5 / Math.sqrt(size.diameter) : DRIFT;
  const pulse: number = size.kind === "open" ? PULSE : 0;
  const phase: number = 2 * Math.PI * draw(0);
  function tongue(index: number, part: Pick<ITongue, "x" | "z" | "radius" | "height">): ITongue {
    const channel: string = String(index);
    return { ...part, wide: noise(channel, "wide"), east: noise(channel, "east"), south: noise(channel, "south") };
  }
  const tongues: ITongue[] = [];
  if (size.kind === "small") tongues.push(tongue(0, { x: 0, z: 0, radius: size.radius, height }));
  else {
    const bed: number = size.diameter / 2;
    tongues.push(tongue(0, { x: 0, z: 0, radius: bed / 2, height }));
    for (let i: number = 1; i <= OUTER; ++i) {
      const angle: number = 2 * Math.PI * (i + draw(2 * i) / 2) / OUTER;
      tongues.push(tongue(i, { x: 0.6 * bed * Math.cos(angle), z: 0.6 * bed * Math.sin(angle), radius: 0.4 * bed,
        height: height * (0.45 + 0.35 * draw(2 * i + 1)) }));
    }
  }

  const levels: number[] = [];
  const widths: number[] = [];
  // Closer rings near the ends, where the outline turns fastest.
  for (let i: number = 1; i < RINGS; ++i) {
    const s: number = (1 - Math.cos(Math.PI * i / RINGS)) / 2;
    levels.push(s);
    widths.push(outline(s) / outline(0.5 / 1.7));
  }
  const still: number = silhouette(levels, widths);
  return {
    rises: true,
    mean: tongues.reduce((sum, item): number => sum + still * item.height * item.radius, 0),
    read(second: number): IFlameSurface.ISample {
      const mesh: IMesh = { positions: [], normals: [], indices: [], uvs: null, skin: null };
      const swell: number = 1 + pulse * Math.sin(2 * Math.PI * rate * second + phase);
      let area: number = 0;
      for (const item of tongues) {
        const tall: number = item.height * swell;
        const radii: number[] = [];
        const rings: IRing[] = [...levels, 1].map((s: number, i: number): IRing => {
          const at: number = CELLS * s - rate * second;
          const lean: number = s * s;
          const radius: number = i === levels.length ? 0 : item.radius * widths[i]! * (1 + RIPPLE * item.wide(at));
          radii.push(radius);
          return { x: item.x * (1 - lean / 2) + lean * SWAY * tall * item.east(at), y: s * tall,
            z: item.z * (1 - lean / 2) + lean * SWAY * tall * item.south(at), radius };
        });
        revolve(mesh, { x: item.x, y: 0, z: item.z, radius: 0 }, rings);
        area += silhouette(levels, radii) * tall;
      }
      return { mesh, area, glow: 1 };
    },
  };
}

type IMesh = IAutoMovieMesh & { normals: number[]; indices: number[] };

interface ITongue {
  /** Seat on the emitter, metres. */
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
  /** Noise of the radius and of the two sideways directions. */
  readonly wide: (at: number) => number;
  readonly east: (at: number) => number;
  readonly south: (at: number) => number;
}

interface IRing {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
}

function outline(s: number): number {
  return Math.sqrt(s) * AutoMovieGeometryMath.pow(1 - s, 1.2);
}

/** Width over the relative height, by the trapezoid rule on the drawn rings. */
function silhouette(levels: readonly number[], radii: readonly number[]): number {
  let area: number = 0;
  for (let i: number = 0; i <= levels.length; ++i)
    area += ((radii[i - 1] ?? 0) + (radii[i] ?? 0)) * ((levels[i] ?? 1) - (levels[i - 1] ?? 0));
  return area;
}

/** Append a closed surface from the seat over the rings. The last ring is the tip. */
function revolve({ positions, normals, indices }: IMesh, seat: IRing, rings: readonly IRing[]): void {
  const base: number = positions.length / 3;
  const tip: IRing = rings.at(-1)!;
  const under: IRing = rings.at(-2)!;
  const last: number = base + 1 + (rings.length - 1) * CORNERS;
  positions.push(seat.x, seat.y, seat.z);
  normals.push(0, -1, 0);
  for (let i: number = 0; i < rings.length - 1; ++i) {
    const ring: IRing = rings[i]!;
    const below: IRing = rings[i - 1] ?? seat;
    const above: IRing = rings[i + 1]!;
    for (let j: number = 0; j < CORNERS; ++j) {
      const cos: number = Math.cos(2 * Math.PI * j / CORNERS);
      const sin: number = Math.sin(2 * Math.PI * j / CORNERS);
      positions.push(ring.x + ring.radius * cos, ring.y, ring.z + ring.radius * sin);
      // The cross product of the tangents up the outline and round the ring.
      const rise: number = above.y - below.y;
      const out: number = above.radius - below.radius + (above.x - below.x) * cos + (above.z - below.z) * sin;
      const length: number = Math.hypot(rise, out);
      normals.push(rise * cos / length, -out / length, rise * sin / length);
      const here: number = base + 1 + i * CORNERS + j;
      const next: number = base + 1 + i * CORNERS + (j + 1) % CORNERS;
      if (i === 0) indices.push(base, here, next);
      if (i === rings.length - 2) indices.push(here, last, next);
      else indices.push(here, here + CORNERS, next, next, here + CORNERS, next + CORNERS);
    }
  }
  const end: number = Math.hypot(tip.x - under.x, tip.y - under.y, tip.z - under.z);
  positions.push(tip.x, tip.y, tip.z);
  normals.push((tip.x - under.x) / end, (tip.y - under.y) / end, (tip.z - under.z) / end);
}

function disc(radius: number): IAutoMovieMesh {
  const positions: number[] = [0, 0, 0];
  const normals: number[] = [0, 1, 0];
  const indices: number[] = [];
  for (let j: number = 0; j < CORNERS; ++j) {
    const angle: number = 2 * Math.PI * j / CORNERS;
    positions.push(radius * Math.cos(angle), 0, radius * Math.sin(angle));
    normals.push(0, 1, 0);
    indices.push(0, 1 + (j + 1) % CORNERS, 1 + j);
  }
  return { positions, normals, indices, uvs: null, skin: null };
}
