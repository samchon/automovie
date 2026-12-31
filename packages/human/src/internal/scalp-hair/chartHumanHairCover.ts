import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairChart } from "./IHumanHairChart";

/**
 * Open an empty chart of the directions out of a head.
 *
 * The distance from its middle is the angle from the crown, so
 * no seam runs over the head. A hair covers a cell by the solid angle it takes
 * up, over that of the cell. So its cover is the number of hairs that a look
 * at the skin meets on average, and skin under a cover of three shows
 * through hair that lies at random on e^-3 of its area.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the chart by the angle from the
 *   crown
 *
 * @param centre Middle of the head, figure metres.
 */
export function chartHumanHairCover(
  centre: AutoMovieVector3Tuple,
): IHumanHairChart {
  const field = (): Float32Array => new Float32Array(WIDTH * WIDTH);

  function locate(x: number, y: number, z: number): number {
    const [ahead, aside]: [number, number] = [x - centre[0], z - centre[2]];
    const flat: number = Math.sqrt(ahead * ahead + aside * aside);
    return project(ahead, aside, flat, AutoMovieGeometryMath.atan2(flat, y - centre[1]));
  }

  function project(ahead: number, aside: number, flat: number, angle: number): number {
    const stretch: number = SCALE * angle /
      Math.max(1e-9, flat);
    return Math.round(WIDTH / 2 + stretch * ahead) +
      WIDTH * Math.round(WIDTH / 2 + stretch * aside);
  }

  return {
    width: WIDTH,
    field,
    locate,
    walk(positions, points, hair, visit): void {
      const first: number = 3 * points * hair;
      for (let k: number = 1; k < points; ++k) {
        const at: number = first + 3 * k;
        const x: number = positions[at - 3]!;
        const y: number = positions[at - 2]!;
        const z: number = positions[at - 1]!;
        const dx: number = positions[at]! - x;
        const dy: number = positions[at + 1]! - y;
        const dz: number = positions[at + 2]! - z;
        const steps: number = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy + dz * dz) / STEP));
        for (let s: number = 0; s < steps; ++s) {
          const t: number = (s + 0.5) / steps;
          const px: number = x + t * dx;
          const py: number = y + t * dy;
          const pz: number = z + t * dz;
          const rx: number = px - centre[0];
          const ry: number = py - centre[1];
          const rz: number = pz - centre[2];
          const flat: number = Math.sqrt(rx * rx + rz * rz);
          const far: number = Math.sqrt(flat * flat + ry * ry);
          // The part of the step across the look, over the area of the cell there.
          const [cx, cy, cz]: [number, number, number] = [ry * dz - rz * dy, rz * dx - rx * dz, rx * dy - ry * dx];
          const across: number = Math.sqrt(cx * cx + cy * cy + cz * cz) / (far * steps);
          const angle: number = AutoMovieGeometryMath.atan2(flat, ry);
          // The way from the axis over the distance is the sine of the angle from the crown.
          const cell: number = far * far / (SCALE * SCALE) * (angle < 1e-6 ? 1 : flat / (far * angle));
          visit(project(rx, rz, flat, angle), across / Math.max(1e-12, cell), points * hair + k);
        }
      }
    },
  };
}

/** Cells to a radian, a millimetre of a head's skin each. */
const SCALE: number = 100;

/** Cells of an edge, for every direction. */
const WIDTH: number = 2 * Math.ceil(Math.PI * SCALE) + 8;

/** Longest step along a hair, a cell, metres. */
const STEP: number = 0.001;
