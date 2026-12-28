import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshBuildingOperations,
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
    const mesh: IAutoMovieMesh =
      AutoMovieGeometryMeshBuildingOperations.buildDiscMesh(bed, CORNERS);
    const area: number = Math.PI * bed * bed;
    return {
      rise: null,
      mean: area,
      read: (): IFlameSurface.ISample => ({ mesh, area }),
    };
  }

  const levels: Float64Array = new Float64Array(RINGS);
  const widths: Float64Array = new Float64Array(RINGS);
  // Closer rings near the ends, where the outline turns fastest.
  for (let i: number = 1; i < RINGS; ++i) {
    const s: number = (1 -
      AutoMovieGeometryMath.cos((Math.PI * i) / RINGS)) /
      2;
    levels[i - 1] = s;
    // The widest place is 1 / e of the height.
    widths[i - 1] = Math.sqrt(-Math.E * s * AutoMovieGeometryMath.log(s));
  }
  levels[RINGS - 1] = 1;
  widths[RINGS - 1] = 0;
  const still: number = (Math.PI / 4) * silhouette(levels, widths);
  const rx: Float64Array = new Float64Array(RINGS);
  const ry: Float64Array = new Float64Array(RINGS);
  const rz: Float64Array = new Float64Array(RINGS);
  if (heatRelease === undefined) {
    const rr: Float64Array = new Float64Array(RINGS);
    const positions: number[] = new Array<number>(TONGUE_FLOATS);
    const normals: number[] = new Array<number>(TONGUE_FLOATS);
    const indices: number[] =
      AutoMovieGeometryMeshBuildingOperations.buildRevolvedSpineIndices(
        1,
        RINGS,
        CORNERS,
      );
    const gain: number = 0.6 *
      AutoMovieGeometryGravity.STANDARD *
      gravity *
      (1500 / 300 -
      1);
    for (let i: number = 0; i < RINGS; ++i) {
      const s: number = levels[i]!;
      const y: number = s * height;
      const risen: number = Math.sqrt((2 * y) / gain);
      rx[i] = east * risen;
      ry[i] = y;
      rz[i] = south * risen;
      rr[i] = bed * widths[i]!;
    }
    AutoMovieGeometryMeshBuildingOperations.writeRevolvedSpineSurface(
      positions,
      normals,
      0,
      0,
      0,
      0,
      rx,
      ry,
      rz,
      rr,
      RINGS,
      CORNERS,
      COS_TABLE,
      SIN_TABLE,
    );
    const mesh: IAutoMovieMesh = {
      positions,
      normals,
      indices,
      uvs: null,
      skin: null,
    };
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
  const ahead: number = Math.ceil((rate * height * (1 + swing)) / speed);
  const layout: (index: number) => number = AutoMovieGeometryRandom.createRandom(
    seed("layout"),
  ).float;
  const phase: number = 2 * Math.PI * layout(0);
  const outer: number = height * AutoMovieGeometryMath.pow(7, -0.4);
  const tongues: ITongue[] = Array.from({ length: 7 }, (_, i): ITongue => {
    const angle: number = (2 * Math.PI * (i + layout(1))) / 6;
    const away: number = i ? (2 * bed) / 3 : 0;
    return {
      x: away * AutoMovieGeometryMath.cos(angle),
      z: away * AutoMovieGeometryMath.sin(angle),
      height: i ? outer : height,
      eastDraw: AutoMovieGeometryRandom.createRandom(seed(String(i), "east")).float,
      southDraw: AutoMovieGeometryRandom.createRandom(seed(String(i), "south")).float,
    };
  });
  const radius: number = bed / 3;
  const mean: number = tongues.reduce(
    (sum, item): number => sum + still * radius * item.height,
    0,
  );
  // Topology is invariant across frames; precompute once and share.
  const sharedIndices: number[] =
    AutoMovieGeometryMeshBuildingOperations.buildRevolvedSpineIndices(
      tongues.length,
      RINGS,
      CORNERS,
    );
  const totalFloats: number = tongues.length * TONGUE_FLOATS;
  const ringRadii: Float64Array = new Float64Array(RINGS);
  for (let i: number = 0; i < RINGS; ++i) ringRadii[i] = radius * widths[i]!;
  const invSpeed: number = 1 / speed;
  const windEastPerY: number = east * invSpeed;
  const windSouthPerY: number = south * invSpeed;
  return {
    rise,
    mean,
    read(second: number): IFlameSurface.ISample {
      const swell: number =
        1 + swing * AutoMovieGeometryMath.sin(2 * Math.PI * rate * second + phase);
      const area: number = mean * swell;
      let built: IAutoMovieMesh | null = null;
      return {
        area,
        get mesh(): IAutoMovieMesh {
          if (built !== null) return built;
          const positions: number[] = new Array<number>(totalFloats);
          const normals: number[] = new Array<number>(totalFloats);
          // Tongues 1..6 share the exact same outer height, so their 24-ring
          // elevation, pulse index and smoothstep trig depend only on `second`
          // and are computed once for all 6 outer tongues (48 vs 168 cos/sin pairs).
          const outerY: Float64Array = new Float64Array(RINGS);
          const outerIndex: Int32Array = new Int32Array(RINGS);
          const outerCos: Float64Array = new Float64Array(RINGS);
          const outerSin: Float64Array = new Float64Array(RINGS);
          const outerScaledHeight: number = outer * swell;
          for (let i: number = 0; i < RINGS; ++i) {
            const y: number = levels[i]! * outerScaledHeight;
            const at: number = ahead + rate * (second - y * invSpeed);
            const index: number = Math.floor(at);
            const part: number = at - index;
            const blend: number = part * part * (3 - 2 * part);
            outerY[i] = y;
            outerIndex[i] = index;
            outerCos[i] = evaluateFlameQuarterWave(1 - blend);
            outerSin[i] = evaluateFlameQuarterWave(blend);
          }
          for (let t: number = 0; t < tongues.length; ++t) {
            const item: ITongue = tongues[t]!;
            const eastDraw: (index: number) => number = item.eastDraw;
            const southDraw: (index: number) => number = item.southDraw;
            // Strictly intra-call cache of the last integer pulse bracket per
            // tongue: `at` moves monotonically over ~1 pulse across all 24 rings.
            let lastIndex: number = NaN;
            let e0: number = 0;
            let e1: number = 0;
            let s0: number = 0;
            let s1: number = 0;
            const isOuter: boolean = t > 0;
            const scaledHeight: number = isOuter
              ? outerScaledHeight
              : item.height * swell;
            for (let i: number = 0; i < RINGS; ++i) {
              let y: number;
              let index: number;
              let cosTurn: number;
              let sinTurn: number;
              if (isOuter) {
                y = outerY[i]!;
                index = outerIndex[i]!;
                cosTurn = outerCos[i]!;
                sinTurn = outerSin[i]!;
              } else {
                y = levels[i]! * scaledHeight;
                const at: number = ahead + rate * (second - y * invSpeed);
                index = Math.floor(at);
                const part: number = at - index;
                const blend: number = part * part * (3 - 2 * part);
                cosTurn = evaluateFlameQuarterWave(1 - blend);
                sinTurn = evaluateFlameQuarterWave(blend);
              }
              if (index !== lastIndex) {
                if (index === lastIndex - 1) {
                  e1 = e0;
                  e0 = eastDraw(index);
                  s1 = s0;
                  s0 = southDraw(index);
                } else if (index === lastIndex + 1) {
                  e0 = e1;
                  e1 = eastDraw(index + 1);
                  s0 = s1;
                  s1 = southDraw(index + 1);
                } else {
                  e0 = eastDraw(index);
                  e1 = eastDraw(index + 1);
                  s0 = southDraw(index);
                  s1 = southDraw(index + 1);
                }
                lastIndex = index;
              }
              const eastEddy: number =
                SQRT12 * ((e0 - 0.5) * cosTurn + (e1 - 0.5) * sinTurn);
              const southEddy: number =
                SQRT12 * ((s0 - 0.5) * cosTurn + (s1 - 0.5) * sinTurn);
              rx[i] = item.x + 0.19 * y * eastEddy + windEastPerY * y;
              ry[i] = y;
              rz[i] = item.z + 0.19 * y * southEddy + windSouthPerY * y;
            }
            AutoMovieGeometryMeshBuildingOperations.writeRevolvedSpineSurface(
              positions,
              normals,
              t * TONGUE_FLOATS,
              item.x,
              0,
              item.z,
              rx,
              ry,
              rz,
              ringRadii,
              RINGS,
              CORNERS,
              COS_TABLE,
              SIN_TABLE,
            );
          }
          built = {
            positions,
            normals,
            indices: sharedIndices,
            uvs: null,
            skin: null,
          };
          return built;
        },
      };
    },
  };
}
/** Rings between the ends, and corners of a ring: 0.5 % of the radius at most. */
const RINGS: number = 24;

const CORNERS: number = 32;

const TONGUE_VERTICES: number = 2 + (RINGS - 1) * CORNERS;

const TONGUE_FLOATS: number = TONGUE_VERTICES * 3;

/**
 * Exact-endpoint degree-5 polynomial approximation of `sin((pi/2) * u)` on
 * `u in [0, 1]` (`f(0) = 0`, `f(1) = 1`, max error `5.44e-4`, yielding
 * `<= 0.035%` turbulent eddy vertex displacement relative to flame height).
 */
export function evaluateFlameQuarterWave(u: number): number {
  const u2: number = u * u;
  return u * (QUARTER_WAVE_C1 + u2 * (QUARTER_WAVE_C3 + u2 * QUARTER_WAVE_C5));
}

const QUARTER_WAVE_C1: number = Math.PI / 2;
const QUARTER_WAVE_C3: number = -(QUARTER_WAVE_C1 * QUARTER_WAVE_C1 * QUARTER_WAVE_C1) / 6;
const QUARTER_WAVE_C5: number = 1 - QUARTER_WAVE_C1 - QUARTER_WAVE_C3;

const SQRT12: number = Math.sqrt(12);

const COS_TABLE: Float64Array = Float64Array.from(
  { length: CORNERS },
  (_, j: number): number =>
    AutoMovieGeometryMath.cos((2 * Math.PI * j) / CORNERS),
);

const SIN_TABLE: Float64Array = Float64Array.from(
  { length: CORNERS },
  (_, j: number): number =>
    AutoMovieGeometryMath.sin((2 * Math.PI * j) / CORNERS),
);

interface ITongue {
  /** Seat on the bed, metres. */
  readonly x: number;
  readonly z: number;
  readonly height: number;
  /** Independent uniform draws in `[0, 1)` per integer pulse index. */
  readonly eastDraw: (index: number) => number;
  readonly southDraw: (index: number) => number;
}

/** Width over the relative height, by the trapezoid rule on the drawn rings. */
function silhouette(
  levels: Float64Array,
  radii: Float64Array,
): number {
  let area: number = 0;
  let prevLevel: number = 0;
  let prevRadius: number = 0;
  for (let i: number = 0; i < RINGS; ++i) {
    const level: number = levels[i]!;
    const radius: number = radii[i]!;
    area += (prevRadius + radius) * (level - prevLevel);
    prevLevel = level;
    prevRadius = radius;
  }
  return area;
}
