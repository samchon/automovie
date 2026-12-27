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
  return {
    representation: "card",
    positions,
    normals,
    uvs,
    indices,
    write({ points: way }: IHumanLashShafts): void {
      if (way.length !== 3 * count)
        throw new RangeError("Lash shafts do not match the mesh");
      positions.set(way);
      for (let rail: number = 0; rail < rails.count; ++rail) {
        const first: number = rail - rail % COLUMNS;
        const left: number = 3 * points * Math.max(first, rail - 1);
        const right: number = 3 * points * Math.min(first + COLUMNS - 1, rail + 1);
        for (let k: number = 0; k < points; ++k) {
          const at: number = 3 * (points * rail + k);
          const before: number = k === 0 ? at : at - 3;
          const after: number = k === points - 1 ? at : at + 3;
          const [ax, ay, az]: number[] = [0, 1, 2].map(
            (axis: number): number => way[right + 3 * k + axis]! - way[left + 3 * k + axis]!,
          );
          const [bx, by, bz]: number[] = [0, 1, 2].map(
            (axis: number): number => way[after + axis]! - way[before + axis]!,
          );
          const nx: number = ay! * bz! - az! * by!;
          const ny: number = az! * bx! - ax! * bz!;
          const nz: number = ax! * by! - ay! * bx!;
          const size: number = AutoMovieGeometryMath.hypot(nx, ny, nz) || 1;
          normals[at] = nx / size;
          normals[at + 1] = ny / size;
          normals[at + 2] = nz / size;
        }
      }
    },
  };
}

/** Rails of a card. */
const COLUMNS: number = 2;
