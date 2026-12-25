import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type { IAutoMovieFlameCue, IAutoMovieMesh } from "@automovie/interface";

import type { IFlameAir } from "./IFlameAir";
import type { IFlameSurface } from "./IFlameSurface";
import { flameAir } from "./flameAir";
import { flameHeight } from "./flameHeight";

/**
 * Prepare a flame from its size and seed. The result keeps no state between
 * reads, so that a seek and a split render show the same flame.
 *
 * The outline is the sheet where the fuel of a small source meets the air that
 * it burns with: `r² ∝ −s ln s` over the relative height `s`. This is the limit
 * of the extended Roper model with a constant gas speed, whose normalized
 * shapes are nearly identical for all hydrocarbons: Krishnan et al., "Analytical
 * models for flame shapes", Combustion Theory and Modelling 12, 2008, section 2.
 *
 * A flame without a stated heat is laminar and stands still in still air. A fire
 * of a stated heat is turbulent:
 *
 * - Its bed is divided into seven equal circles, the densest layout. The middle
 *   one carries the height of the whole fire, and each outer one that of a
 *   seventh of the heat, since the height goes with the heat by the power 2/5.
 * - It pulses at `1.5 / √D` hertz: Cetegen and Ahmed, "Experiments on the
 *   periodic instability of buoyant plumes and pool fires", Combustion and Flame
 *   93, 1993, 157–184. The tip travels between the ends of the intermittent
 *   flame, 0.08 and 0.20 m / kW^(2/5), where the gas rises at 1.9 Q^(1/5) m/s:
 *   McCaffrey, "Purely buoyant diffusion flames", NBSIR 79-1910, 1979, table 1.
 * - The gas moves sideways by 19 % of its rise, as the standard deviation:
 *   Shabbir and George, "Experiments on a round turbulent buoyant plume", NASA
 *   TM 105955, 1992. The eddies come at the rate of the pulses and rise with the
 *   gas.
 *
 * Wind carries the gas aside for as long as it has risen, and the gas burns for
 * the same time as in still air. The gas of a laminar flame starts at rest and
 * gains `0.6 g (Tf / Ta − 1)` with 1500 K in air of 300 K: Roper, "The
 * prediction of laminar jet diffusion flame sizes: Part I", Combustion and Flame
 * 29, 1977, 219–226. The height of such a flame does not depend on gravity. Of
 * a turbulent fire, the speed goes with `g^(2/5)` and the pulse with `g^(1/2)`.
 *
 * Without a height the bed glows as a disc in the frame of its emitter.
 */
export function prepareFlameSurface(
  cue: Pick<IAutoMovieFlameCue, "seed" | "size" | "wind" | "gravity">,
): IFlameSurface {
  const { radius: bed, heatRelease } = cue.size;
  const { gravity, rotation: rise, east, south }: IFlameAir = flameAir(cue);
  const height: number = cue.size.height ??
    (heatRelease === undefined
      ? 0
      : flameHeight(heatRelease, 2 * bed, gravity));
  if (height <= 0) {
    const mesh: IAutoMovieMesh = disc(bed);
    const area: number = Math.PI * bed * bed;
    return {
      rise: null,
      mean: area,
      read: (): IFlameSurface.ISample => ({ mesh, area }),
    };
  }

  const levels: number[] = [];
  const widths: number[] = [];
  // Closer rings near the ends, where the outline turns fastest.
  for (let i: number = 1; i < RINGS; ++i) {
    const s: number = (1 - AutoMovieGeometryMath.cos((Math.PI * i) / RINGS)) / 2;
    levels.push(s);
    // The widest place is 1 / e of the height.
    widths.push(Math.sqrt(-Math.E * s * AutoMovieGeometryMath.log(s)));
  }
  const still: number = Math.PI / 4 * silhouette(levels, widths);
  if (heatRelease === undefined) {
    const mesh: IMesh = {
      positions: [],
      normals: [],
      indices: [],
      uvs: null,
      skin: null,
    };
    const gain: number = 0.6 * AutoMovieGeometryGravity.STANDARD * gravity * (1500 / 300 - 1);
    revolve(
      mesh,
      { x: 0, y: 0, z: 0, radius: 0 },
      [...levels, 1].map((s: number, i: number): IRing => {
        const y: number = s * height;
        const risen: number = Math.sqrt(2 * y / gain);
        return {
          x: east * risen,
          y,
          z: south * risen,
          radius: bed * (widths[i] ?? 0),
        };
      }),
    );
    const area: number = still * bed * height;
    return {
      rise,
      mean: area,
      read: (): IFlameSurface.ISample => ({ mesh, area }),
    };
  }

  function seed(...channel: string[]): string {
    return AutoMovieGeometryRandom.deriveSeed(
      String(cue.seed),
      "flame",
      ...channel,
    );
  }
  const rate: number = 1.5 * Math.sqrt(gravity / (2 * bed));
  const speed: number = 1.9 *
    AutoMovieGeometryMath.pow(heatRelease, 0.2) *
    AutoMovieGeometryMath.pow(gravity, 0.4);
  const swing: number = (0.2 - 0.08) / (0.2 + 0.08);
  // The gas at the highest tip left the bed this many pulses ago.
  const ahead: number = Math.ceil(rate * height * (1 + swing) / speed);
  const layout: (index: number) => number = AutoMovieGeometryRandom.createRandom(
    seed("layout"),
  ).float;
  const phase: number = 2 * Math.PI * layout(0);
  const outer: number = height * AutoMovieGeometryMath.pow(7, -0.4);
  const tongues: ITongue[] = Array.from({ length: 7 }, (_, i): ITongue => {
    const angle: number = 2 * Math.PI * (i + layout(1)) / 6;
    const away: number = i ? 2 * bed / 3 : 0;
    return {
      x: away * AutoMovieGeometryMath.cos(angle),
      z: away * AutoMovieGeometryMath.sin(angle),
      height: i ? outer : height,
      east: eddies(seed(String(i), "east")),
      south: eddies(seed(String(i), "south")),
    };
  });
  const radius: number = bed / 3;
  const mean: number = tongues.reduce(
    (sum, item): number => sum + still * radius * item.height,
    0,
  );
  return {
    rise,
    mean,
    read(second: number): IFlameSurface.ISample {
      const mesh: IMesh = { positions: [], normals: [], indices: [], uvs: null, skin: null };
      const swell: number =
        1 + swing * AutoMovieGeometryMath.sin(2 * Math.PI * rate * second + phase);
      for (const item of tongues)
        revolve(mesh, { x: item.x, y: 0, z: item.z, radius: 0 }, [...levels, 1].map((
          s: number,
          i: number,
        ): IRing => {
          const y: number = s * item.height * swell;
          const at: number = ahead + rate * (second - y / speed);
          return { x: item.x + 0.19 * y * item.east(at) + east * y / speed, y,
            z: item.z + 0.19 * y * item.south(at) + south * y / speed,
            radius: radius * (widths[i] ?? 0) };
        }));
      return { mesh, area: mean * swell };
    },
  };
}
/** Rings between the ends, and corners of a ring: 0.5 % of the radius at most. */
const RINGS: number = 24;

const CORNERS: number = 32;

type IMesh = IAutoMovieMesh & { positions: number[]; normals: number[]; indices: number[] };

interface ITongue {
  /** Seat on the bed, metres. */
  readonly x: number;
  readonly z: number;
  readonly height: number;
  /** Sideways speed over its standard deviation, after a count of pulses. */
  readonly east: (pulses: number) => number;
  readonly south: (pulses: number) => number;
}

interface IRing {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
}

/**
 * A smooth random signal with one independent value for each unit, an expected
 * value of 0 and a variance of exactly 1 everywhere.
 */
function eddies(seed: string): (at: number) => number {
  const draw: (index: number) => number = AutoMovieGeometryRandom.createRandom(
    seed,
  ).float;
  return (at: number): number => {
    const index: number = Math.floor(at);
    const part: number = at - index;
    const turn: number = Math.PI / 2 * part * part * (3 - 2 * part);
    // A uniform value has a variance of 1 / 12.
    return (
      Math.sqrt(12) *
      ((draw(index) - 0.5) * AutoMovieGeometryMath.cos(turn) +
        (draw(index + 1) - 0.5) * AutoMovieGeometryMath.sin(turn))
    );
  };
}

/** Width over the relative height, by the trapezoid rule on the drawn rings. */
function silhouette(
  levels: readonly number[],
  radii: readonly number[],
): number {
  let area: number = 0;
  for (let i: number = 0; i <= levels.length; ++i)
    area +=
      ((radii[i -
      1] ??
      0) +
      (radii[i] ??
      0)) * ((levels[i] ??
      1) -
      (levels[i -
      1] ??
      0));
  return area;
}

/** Append a closed surface from the seat over the rings. The last ring is the tip. */
function revolve(
  { positions, normals, indices }: IMesh,
  seat: IRing,
  rings: readonly IRing[],
): void {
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
      const cos: number = AutoMovieGeometryMath.cos((2 * Math.PI * j) / CORNERS);
      const sin: number = AutoMovieGeometryMath.sin((2 * Math.PI * j) / CORNERS);
      positions.push(
        ring.x + ring.radius * cos,
        ring.y,
        ring.z + ring.radius * sin,
      );
      // The cross product of the tangents up the outline and round the ring.
      const rise: number = above.y - below.y;
      const out: number = above.radius - below.radius +
        (above.x -
        below.x) * cos +
        (above.z -
        below.z) * sin;
      const length: number = AutoMovieGeometryMath.hypot(rise, out);
      normals.push(rise * cos / length, -out / length, rise * sin / length);
      const here: number = base + 1 + i * CORNERS + j;
      const next: number = base + 1 + i * CORNERS + (j + 1) % CORNERS;
      if (i === 0) indices.push(base, here, next);
      if (i === rings.length - 2) indices.push(here, last, next);
      else indices.push(here, here + CORNERS, next, next, here + CORNERS, next + CORNERS);
    }
  }
  const end: number = AutoMovieGeometryMath.hypot(
    tip.x - under.x,
    tip.y - under.y,
    tip.z - under.z,
  );
  positions.push(tip.x, tip.y, tip.z);
  normals.push(
    (tip.x - under.x) / end,
    (tip.y - under.y) / end,
    (tip.z - under.z) / end,
  );
}

function disc(radius: number): IAutoMovieMesh {
  const positions: number[] = [0, 0, 0];
  const normals: number[] = [0, 1, 0];
  const indices: number[] = [];
  for (let j: number = 0; j < CORNERS; ++j) {
    const angle: number = 2 * Math.PI * j / CORNERS;
    positions.push(
      radius * AutoMovieGeometryMath.cos(angle),
      0,
      radius * AutoMovieGeometryMath.sin(angle),
    );
    normals.push(0, 1, 0);
    indices.push(0, 1 + (j + 1) % CORNERS, 1 + j);
  }
  return { positions, normals, indices, uvs: null, skin: null };
}
