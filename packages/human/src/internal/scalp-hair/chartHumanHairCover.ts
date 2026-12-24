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
 * @reference Humanoit src/hair-studio/surface-flow.js at ab8ca9cf (MIT), `surfaceChart`:
 *   the chart by the angle from the crown.
 *
 * @param centre Middle of the head, figure metres.
 */
export function chartHumanHairCover(
  centre: AutoMovieVector3Tuple,
): IHumanHairChart {
  const field = (): Float32Array => new Float32Array(WIDTH * WIDTH);

  function locate(x: number, y: number, z: number): number {
    const flat: number = Math.hypot(x - centre[0], z - centre[2]);
    const stretch: number = SCALE * Math.atan2(flat, y - centre[1]) /
      Math.max(1e-9, flat);
    return Math.round(WIDTH / 2 + stretch * (x - centre[0])) +
      WIDTH * Math.round(WIDTH / 2 + stretch * (z - centre[2]));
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
        const steps: number = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / STEP));
        for (let s: number = 0; s < steps; ++s) {
          const t: number = (s + 0.5) / steps;
          const px: number = x + t * dx;
          const py: number = y + t * dy;
          const pz: number = z + t * dz;
          const rx: number = px - centre[0];
          const ry: number = py - centre[1];
          const rz: number = pz - centre[2];
          const far: number = Math.hypot(rx, ry, rz);
          // The part of the step across the look, over the area of the cell there.
          const across: number = Math.hypot(ry * dz - rz * dy, rz * dx - rx * dz, rx * dy - ry * dx) / (far * steps);
          const angle: number = Math.acos(Math.max(-1, Math.min(1, ry / far)));
          const cell: number = far * far / (SCALE * SCALE) * (angle < 1e-6 ? 1 : Math.sin(angle) / angle);
          visit(locate(px, py, pz), across / Math.max(1e-12, cell), points * hair + k);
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
