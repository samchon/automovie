import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { readRotatedVector } from "../../../math/internal/readRotatedVector";
import type { IPoseCompositionTables } from "./IPoseCompositionTables";
import type { IPoseFrames } from "./IPoseFrames";
import { createPoseFrames } from "./createPoseFrames";

/**
 * Compose admitted articulations in one parent-first pass.
 *
 * Keep the arithmetic grouping of quaternion multiplication, vector rotation
 * and vector addition. Use the supplied root for rows with no parent.
 * Scale is omitted. Inputs pass through without normalization.
 *
 * @param indices Selected rows. Each parent must precede its child in the
 * selection or already be in the output. Omission selects every row.
 * @param output Reusable frames. Unselected rows keep their values.
 * @returns A composer whose call-owned frame buffer takes precedence over
 * the preparation's output.
 */
export function prepareComposePoseFrames(
  tables: IPoseCompositionTables,
  indices?: readonly number[],
  output?: IPoseFrames,
): (
  articulations: Float64Array,
  rootRotation: IAutoMovieQuaternion,
  rootTranslation: IAutoMovieVector3,
  into?: IPoseFrames,
) => IPoseFrames {
  const parents: Int32Array = tables.parents;
  const rests: Float64Array = tables.rests;
  const offsets: Float64Array = tables.offsets;
  return (
    articulations: Float64Array,
    rootRotation: IAutoMovieQuaternion,
    rootTranslation: IAutoMovieVector3,
    into?: IPoseFrames,
  ): IPoseFrames => {
    const work: IPoseFrames = into ?? output ?? createPoseFrames(tables.count);
    const { local, rotation: world, position: place }: IPoseFrames = work;
    const rootX: number = rootRotation.x;
    const rootY: number = rootRotation.y;
    const rootZ: number = rootRotation.z;
    const rootW: number = rootRotation.w;
    const originX: number = rootTranslation.x;
    const originY: number = rootTranslation.y;
    const originZ: number = rootTranslation.z;
    const count: number = indices?.length ?? tables.count;
    for (let ordinal: number = 0; ordinal < count; ++ordinal) {
      const index: number = indices === undefined
        ? ordinal
        : indices[ordinal]!;
      const q: number = 4 * index;
      const v: number = 3 * index;

      // local = rest x articulation
      const ax: number = rests[q]!;
      const ay: number = rests[q + 1]!;
      const az: number = rests[q + 2]!;
      const aw: number = rests[q + 3]!;
      const bx: number = articulations[q]!;
      const by: number = articulations[q + 1]!;
      const bz: number = articulations[q + 2]!;
      const bw: number = articulations[q + 3]!;
      const lx: number = aw * bx + ax * bw + ay * bz - az * by;
      const ly: number = aw * by - ax * bz + ay * bw + az * bx;
      const lz: number = aw * bz + ax * by - ay * bx + az * bw;
      const lw: number = aw * bw - ax * bx - ay * by - az * bz;
      local[q] = lx;
      local[q + 1] = ly;
      local[q + 2] = lz;
      local[q + 3] = lw;

      // The parent's frame, or the root for a bone without one.
      const parent: number = parents[index]!;
      let px: number = rootX;
      let py: number = rootY;
      let pz: number = rootZ;
      let pw: number = rootW;
      let ox: number = originX;
      let oy: number = originY;
      let oz: number = originZ;
      if (parent >= 0) {
        const pq: number = 4 * parent;
        const pv: number = 3 * parent;
        px = world[pq]!;
        py = world[pq + 1]!;
        pz = world[pq + 2]!;
        pw = world[pq + 3]!;
        ox = place[pv]!;
        oy = place[pv + 1]!;
        oz = place[pv + 2]!;
      }

      // world = parent x local
      world[q] = pw * lx + px * lw + py * lz - pz * ly;
      world[q + 1] = pw * ly - px * lz + py * lw + pz * lx;
      world[q + 2] = pw * lz + px * ly - py * lx + pz * lw;
      world[q + 3] = pw * lw - px * lx - py * ly - pz * lz;

      // position = parent position + parent-rotated rest offset
      const vx: number = offsets[v]!;
      const vy: number = offsets[v + 1]!;
      const vz: number = offsets[v + 2]!;
      const tx: number = 2 * (py * vz - pz * vy);
      const ty: number = 2 * (pz * vx - px * vz);
      const tz: number = 2 * (px * vy - py * vx);
      let rx: number = vx + pw * tx + (py * tz - pz * ty);
      let ry: number = vy + pw * ty + (pz * tx - px * tz);
      let rz: number = vz + pw * tz + (px * ty - py * tx);
      if (!(Math.max(Math.abs(rx), Math.abs(ry), Math.abs(rz)) < Infinity)) {
        const recovered: IAutoMovieVector3 | null = readRotatedVector.recoverRotation(
          { x: px, y: py, z: pz, w: pw },
          { x: vx, y: vy, z: vz },
        );
        if (recovered !== null) {
          if (!(Math.abs(rx) < Infinity)) rx = recovered.x;
          if (!(Math.abs(ry) < Infinity)) ry = recovered.y;
          if (!(Math.abs(rz) < Infinity)) rz = recovered.z;
        }
      }
      place[v] = ox + rx;
      place[v + 1] = oy + ry;
      place[v + 2] = oz + rz;
    }
    return work;
  };
}
