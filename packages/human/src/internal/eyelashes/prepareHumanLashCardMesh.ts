import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanLashCards } from "./IHumanLashCards";
import type { IHumanLashMesh } from "./IHumanLashMesh";
import type { IHumanLashShafts } from "./IHumanLashShafts";

/**
 * Build draw buffers for the cards of one side's lashes.
 *
 * `write` takes the shafts sampled from the cards' rails. A vertex is lit from
 * the side of its card, as the flat ribbons of `prepareHumanLashMesh` are.
 *
 * @param cards Cards of one side.
 */
export function prepareHumanLashCardMesh(
  { rails, uvs, indices }: IHumanLashCards,
): IHumanLashMesh {
  const points: number = rails.segments + 1;
  const count: number = rails.count * points;
  const positions: Float32Array = new Float32Array(3 * count);
  const normals: Float32Array = new Float32Array(3 * count);
  const stations: Float64Array = new Float64Array(3 * COLUMNS * 3);
  return {
    representation: "card",
    positions,
    normals,
    uvs,
    indices,
    write({ points: way }: IHumanLashShafts): void {
      if (way.length !== 3 * count)
        throw new RangeError("Lash shafts do not match the mesh");
      // Each pair of rails shares one transverse vector. Keep three
      // stations at source precision until both tangents have used them.
      for (let rail: number = 0; rail < rails.count; rail += COLUMNS) {
        const start: number = 3 * rail * points;
        const stride: number = 3 * points;
        let before: number = 0;
        let current: number = 0;
        for (let k: number = 0; k < points; ++k) {
          const after: number = k + 1 === points ? current : 6 * ((k + 1) % 3);
          for (let next: number = k === 0 ? 0 : k + 1; next <= k + 1 && next < points; ++next) {
            const base: number = 6 * (next % 3);
            for (let col: number = 0; col < COLUMNS; ++col) {
              const offset: number = start + col * stride + 3 * next;
              for (let axis: number = 0; axis < 3; ++axis) {
                const value: number = way[offset + axis]!;
                stations[base + 3 * col + axis] = value;
                positions[offset + axis] = value;
              }
            }
          }
          const ax: number = stations[current + 3]! - stations[current]!;
          const ay: number = stations[current + 4]! - stations[current + 1]!;
          const az: number = stations[current + 5]! - stations[current + 2]!;
          for (let col: number = 0; col < COLUMNS; ++col) {
            const at: number = start + col * stride + 3 * k;
            const left: number = before + 3 * col;
            const right: number = after + 3 * col;
            const bx: number = stations[right]! - stations[left]!;
            const by: number = stations[right + 1]! - stations[left + 1]!;
            const bz: number = stations[right + 2]! - stations[left + 2]!;
            const nx: number = ay * bz - az * by;
            const ny: number = az * bx - ax * bz;
            const nz: number = ax * by - ay * bx;
            const size: number = AutoMovieGeometryMath.hypot(nx, ny, nz) || 1;
            normals[at] = nx / size;
            normals[at + 1] = ny / size;
            normals[at + 2] = nz / size;
          }
          before = current;
          current = after;
        }
      }
    },
  };
}

/** Rails of a card. */
const COLUMNS: number = 2;
