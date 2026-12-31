import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { coarsenHumanHairGrid } from "./coarsenHumanHairGrid";

/**
 * Bake how much light reaches every point of a cut through the hair over it.
 *
 * Each hair leaves
 * its length in a grid of 5 mm cells. A cone from every point outward and up
 * then sums the hair it crosses at five widening distances. The slope of the
 * same grid tilts the light at the edge of a lock.
 *
 * The sky's part is baked, because an asset carries it to every renderer. The skin
 * under the hair reads the same grid, and the cones widen on skin that faces down,
 * across which the hanging hair turns.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the grid of the density and the
 *   light baked from it, ported, and the light of the skin under the hair. It reads the grid
 *   in a shader for lights that move
 *
 * @param strands Hair of the cut.
 * @param centre Middle of the head, figure metres.
 */
export function shadeHumanHair(
  strands: IHumanHairStrands,
  centre: AutoMovieVector3Tuple,
): IHumanHairShade {
  const { positions, points, count, radii }: IHumanHairStrands = strands;
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < positions.length; ++i) {
    const value: number = positions[i]!;
    low[i % 3] = Math.min(low[i % 3]!, value);
    high[i % 3] = Math.max(high[i % 3]!, value);
  }
  const cell: number = Math.max(
    0.005,
    Math.max(high[0]! - low[0]!, high[1]! - low[1]!, high[2]! - low[2]!) / 96,
  );
  const [w, h, l]: number[] = low.map((from: number, k: number): number =>
    Math.ceil((high[k]! - from) / cell) + 4);
  const [ox, oy, oz]: number[] = low.map((from: number): number => from - cell);
  const plane: number = w! * h!;
  const data: Float32Array = new Float32Array(plane * l!);
  const scale: number = 1 / cell;
  // The source's 20,000 hairs carry this width of shadow each.
  const extinction: number = 0.000055 * 20_000 / count;
  // A hair takes light in proportion to its width, less toward its tip as there.
  let roots: number = 0;
  for (let i: number = 0; i < count; ++i) roots += radii[points * i]! / count;
  for (let i: number = 0; i < count; ++i) {
    const first: number = points * i;
    let x: number = (positions[3 * first]! - ox!) * scale;
    let y: number = (positions[3 * first + 1]! - oy!) * scale;
    let z: number = (positions[3 * first + 2]! - oz!) * scale;
    let radius: number = radii[first]!;
    for (let k: number = 1; k < points; ++k) {
      const at: number = 3 * (first + k);
      const nextX: number = (positions[at]! - ox!) * scale;
      const nextY: number = (positions[at + 1]! - oy!) * scale;
      const nextZ: number = (positions[at + 2]! - oz!) * scale;
      const dx: number = nextX - x;
      const dy: number = nextY - y;
      const dz: number = nextZ - z;
      const nextRadius: number = radii[first + k]!;
      const share: number = extinction * (radius + nextRadius) / (2 * roots);
      const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const steps: number = Math.ceil(length);
      const amount: number = length * share * scale / steps;
      for (let s: number = 0; s < steps; ++s) {
        const t: number = (s + 0.5) / steps;
        const a: number = x + t * dx;
        const b: number = y + t * dy;
        const c: number = z + t * dz;
        const base: number = Math.floor(a) +
          w! * Math.floor(b) +
          plane * Math.floor(c);
        const u: number = a - Math.floor(a);
        const v: number = b - Math.floor(b);
        const f: number = c - Math.floor(c);
        for (let corner: number = 0; corner < 8; ++corner)
          data[base +
            (corner &
            1) +
            (corner & 2 ? w! : 0) +
            (corner & 4 ? plane : 0)]! += amount *
            (corner & 1 ? u : 1 - u) * (corner & 2 ? v : 1 - v) * (corner & 4 ? f : 1 - f);
      }
      x = nextX;
      y = nextY;
      z = nextZ;
      radius = nextRadius;
    }
  }

  function sample(x: number, y: number, z: number): number {
    if (x <= 0 || y <= 0 || z <= 0 || x >= w! - 1 || y >= h! - 1 || z >= l! - 1)
      return 0;
    const base: number = Math.floor(x) +
      w! * Math.floor(y) +
      plane * Math.floor(z);
    const u: number = x - Math.floor(x);
    const v: number = y - Math.floor(y);
    const f: number = z - Math.floor(z);
    const near: number = (1 -
      v) * (data[base]! * (1 -
      u) +
      data[base +
      1]! * u) +
      v * (data[base + w!]! * (1 - u) + data[base + w! + 1]! * u);
    const far: number = (1 -
      v) * (data[base +
      plane]! * (1 -
      u) +
      data[base +
      plane +
      1]! * u) +
      v * (data[base +
        plane +
        w!]! * (1 -
        u) +
        data[base +
        plane +
        w! +
        1]! * u);
    return near * (1 - f) + far * f;
  }

  const sky: Float32Array = new Float32Array(count * points);
  const tilts: Float32Array = new Float32Array(3 * count * points);
  for (let i: number = 0; i < sky.length; ++i) {
    const px: number = positions[3 * i]!;
    const py: number = positions[3 * i + 1]!;
    const pz: number = positions[3 * i + 2]!;
    const x: number = (px - ox!) * scale;
    const y: number = (py - oy!) * scale;
    const z: number = (pz - oz!) * scale;
    sky[i] = cone(px, py, pz, x, y, z);
    tilts[3 * i] = sample(x - 1, y, z) - sample(x + 1, y, z);
    tilts[3 * i + 1] = sample(x, y - 1, z) - sample(x, y + 1, z);
    tilts[3 * i + 2] = sample(x, y, z - 1) - sample(x, y, z + 1);
  }

  const wide: ReturnType<typeof coarsenHumanHairGrid> = coarsenHumanHairGrid(
    data.map((depth: number): number => Math.min(FULL, depth)),
    [w!, h!, l!],
  );

  /** Light that comes down a cone, outward and up, from the hair it crosses. */
  function open(px: number, py: number, pz: number): number {
    return cone(px, py, pz, (px - ox!) * scale, (py - oy!) * scale, (pz - oz!) * scale);
  }

  function cone(
    px: number, py: number, pz: number,
    x: number, y: number, z: number,
  ): number {
    const rx: number = px - centre[0];
    const ry: number = Math.max(0, py - centre[1]);
    const rz: number = pz - centre[2];
    const up: number = ry +
      0.55 * Math.sqrt(rx * rx + ry * ry + rz * rz) +
      1e-7;
    const norm: number = Math.sqrt(rx * rx + up * up + rz * rz);
    const dx: number = rx / norm;
    const dy: number = up / norm;
    const dz: number = rz / norm;
    let depth: number = 0;
    for (let ring: number = 0; ring < CONE.length; ring += 2) {
      const reach: number = CONE[ring + 1]!;
      depth +=
        CONE[ring]! * sample(x + reach * dx, y + reach * dy, z + reach * dz);
    }
    return AutoMovieGeometryMath.exp(-1.9 * STRENGTH * depth);
  }

  const skinStep: number = Math.min(1, 0.0062 * scale);
  // Every `wide()` probe in `reach` stays within (0.20 + 5.3) * skinStep cells of `point`,
  // and `wide()` returns 0 beyond 0.5 cells outside [0..dim-1].
  const reachPad: number = (0.5 + 5.5 * skinStep) / scale + 1e-9;
  const reachBounds: readonly [number, number, number, number, number, number] = [
    ox! - reachPad,
    oy! - reachPad,
    oz! - reachPad,
    ox! + (w! - 1) / scale + reachPad,
    oy! + (h! - 1) / scale + reachPad,
    oz! + (l! - 1) / scale + reachPad,
  ];

  /** `strandVisibility` of the source, its light from the sky alone. */
  const reach: IHumanHairShade["reach"] = Object.assign(
    function reach(
      point: AutoMovieVector3Tuple,
      normal: AutoMovieVector3Tuple,
    ): number {
      if (
        point[0] < reachBounds[0] || point[0] > reachBounds[3] ||
        point[1] < reachBounds[1] || point[1] > reachBounds[4] ||
        point[2] < reachBounds[2] || point[2] > reachBounds[5]
      )
        return 1;
      const step: number = skinStep;
      const [nx, ny, nz]: AutoMovieVector3Tuple = normal;
      const size: number = Math.sqrt(nx * nx + (ny + 0.82) * (ny + 0.82) + nz * nz) ||
        1;
      const x: number = (point[0] - ox!) * scale + 0.20 * step * nx;
      const y: number = (point[1] - oy!) * scale + 0.20 * step * ny;
      const z: number = (point[2] - oz!) * scale + 0.20 * step * nz;
      // Below the jaw and the back of the head.
      const spread: number = SPREAD * step * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.08, 0.60, -ny);
      let depth: number = 1.7 * wide(
        x + 3.5 * step * nx / size, y + 3.5 * step * (ny + 0.82) / size, z + 3.5 * step * nz / size,
        3.5 * spread,
      );
      for (let ring: number = 0; ring < SKIN.length; ring += 2) {
        const far: number = SKIN[ring + 1]!;
        const away: number = far * step;
        depth +=
          SKIN[ring]! * wide(x + away * nx, y + away * ny, z + away * nz, far * spread);
      }
      // Light also comes in from the side, and the source lets four tenths through
      // whatever lies over the skin. Skin between hairs on every side has none.
      const [ax, ay, az]: AutoMovieVector3Tuple = nx * nx < 0.5
        ? [0, nz, -ny]
        : [-nz, 0, nx];
      const flat: number = Math.sqrt(ax * ax + ay * ay + az * az);
      let least: number = Infinity;
      for (let turn: number = 0; turn < ROUND.length; turn += 2) {
        const c: number = ROUND[turn]! / flat;
        const s: number = ROUND[turn + 1]! / flat;
        const dx: number = 0.5 * nx + 0.866 * (c * ax + s * (ny * az - nz * ay));
        const dy: number = 0.5 * ny + 0.866 * (c * ay + s * (nz * ax - nx * az));
        const dz: number = 0.5 * nz + 0.866 * (c * az + s * (nx * ay - ny * ax));
        let side: number = 0;
        for (let ring: number = 0; ring < SKIN.length; ring += 2) {
          const away: number = SKIN[ring + 1]! * step;
          side +=
            SKIN[ring]! * wide(x + away * dx, y + away * dy, z + away * dz, 0);
          // All samples and weights are nonnegative. No later ring
          // can lower a side that is already at the current minimum.
          if (side >= least) break;
        }
        least = Math.min(least, side);
        if (least === 0) break;
      }
      return 0.4 * AutoMovieGeometryMath.exp(-2.9 * step * least) +
        0.6 * AutoMovieGeometryMath.exp(-2.9 * step * depth);
    },
    { bounds: reachBounds },
  );

  return { sky, tilts, open, reach };
}

/** Weight and distance in steps of each sample over the skin, straight out of it. */
const SKIN: readonly number[] = [1.46, 0.8, 2.4, 2.55, 2.75, 5.3];

/** Eight even directions round the normal, cosine and sine of each. */
const ROUND: readonly number[] = [
  1,
  0,
  Math.SQRT1_2,
  Math.SQRT1_2,
  0,
  1,
  -Math.SQRT1_2,
  Math.SQRT1_2,
  -1,
  0,
  -Math.SQRT1_2,
  -Math.SQRT1_2,
  0,
  -1,
  Math.SQRT1_2,
  -Math.SQRT1_2,
];

/** Greatest depth of a cell that the source's texture of eight bits holds. */
const FULL: number = 2;

/** Breadth of the source's cone over its length. */
const SPREAD: number = 0.7;

/** Weight and distance in cells of each ring of the cone. */
const CONE: readonly number[] = [
  0.56, 0.32, 1, 1.12, 1.38, 2.35, 1.84, 3.9, 2.25, 6,
];

/** Default depth of the source's shadow. */
const STRENGTH: number = 0.65;
