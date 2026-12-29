import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { ROUND_POLYGON_PAD_SHARE } from "./ROUND_POLYGON_PAD_SHARE";

interface IPreparedEntry {
  readonly index: number;
  readonly solid: IAutoMoviePhysicalShape;
  readonly bounds: ReturnType<typeof preparePhysicalShapeBounds>;
  readonly pad: number;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly cx: number;
  readonly cy: number;
  readonly cz: number;
}

interface IBvhNode {
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly finite: boolean;
  readonly left: number;
  readonly right: number;
  readonly start: number;
  readonly count: number;
}

const IDENTITY_RIGID: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const LEAF_LIMIT: number = 4;

/** Keep the space solids that can meet the passage in XY, in declaration order. */
export function prepareOpeningBlockers(
  solids: readonly IAutoMoviePhysicalShape[],
): (
  opening: Pick<IAutoMovieGeometryPartSpaceCompiled.IOpening, "worldFrame" | "basePassage">,
) => readonly IAutoMoviePhysicalShape[] {
  const entries: IPreparedEntry[] = solids.map((solid, index): IPreparedEntry => {
    const bounds = preparePhysicalShapeBounds(solid);
    const pad: number =
      solid.kind === "sphere" || solid.kind === "capsule"
        ? solid.radius * ROUND_POLYGON_PAD_SHARE
        : 0;
    const world = bounds(IDENTITY_RIGID);
    const minX: number = world.min.x - pad;
    const minY: number = world.min.y - pad;
    const minZ: number = world.min.z - pad;
    const maxX: number = world.max.x + pad;
    const maxY: number = world.max.y + pad;
    const maxZ: number = world.max.z + pad;
    return {
      index,
      solid,
      bounds,
      pad,
      minX,
      minY,
      minZ,
      maxX,
      maxY,
      maxZ,
      cx: minX * 0.5 + maxX * 0.5,
      cy: minY * 0.5 + maxY * 0.5,
      cz: minZ * 0.5 + maxZ * 0.5,
    };
  });

  const order: number[] = entries.map((_, i) => i);
  const nodes: IBvhNode[] = [];
  if (entries.length > 0) buildNode(0, entries.length);
  const rotMatrix: Float64Array = new Float64Array(9);

  return ({ worldFrame, basePassage }) => {
    if (!entries.length || !basePassage.length) return [];
    const toWall = inverse({ position: worldFrame.translation, rotation: worldFrame.rotation });
    let left: number = Infinity;
    let right: number = -Infinity;
    let bottom: number = Infinity;
    let top: number = -Infinity;
    for (const [x, y] of basePassage) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y);
    }

    if (entries.length <= LEAF_LIMIT) {
      const found: IAutoMoviePhysicalShape[] = [];
      for (const { solid, bounds, pad } of entries) {
        const { min, max } = bounds(toWall);
        if (min.x - pad < right && max.x + pad > left && min.y - pad < top && max.y + pad > bottom)
          found.push(solid);
      }
      return found;
    }

    const rot = toWall.rotation;
    writeRotationMatrix(rotMatrix, rot.x, rot.y, rot.z, rot.w);
    const r00: number = rotMatrix[0]!;
    const r01: number = rotMatrix[1]!;
    const r02: number = rotMatrix[2]!;
    const r10: number = rotMatrix[3]!;
    const r11: number = rotMatrix[4]!;
    const r12: number = rotMatrix[5]!;
    const a00: number = Math.abs(r00);
    const a01: number = Math.abs(r01);
    const a02: number = Math.abs(r02);
    const a10: number = Math.abs(r10);
    const a11: number = Math.abs(r11);
    const a12: number = Math.abs(r12);
    const tx: number = toWall.position.x;
    const ty: number = toWall.position.y;
    const absTx: number = Math.abs(tx);
    const absTy: number = Math.abs(ty);

    const matched: number[] = [];
    const stack: number[] = [0];
    while (stack.length > 0) {
      const node: IBvhNode = nodes[stack.pop()!]!;
      if (node.finite) {
        const cx: number = node.minX * 0.5 + node.maxX * 0.5;
        const cy: number = node.minY * 0.5 + node.maxY * 0.5;
        const cz: number = node.minZ * 0.5 + node.maxZ * 0.5;
        const hx: number = node.maxX * 0.5 - node.minX * 0.5;
        const hy: number = node.maxY * 0.5 - node.minY * 0.5;
        const hz: number = node.maxZ * 0.5 - node.minZ * 0.5;
        const wx: number = r00 * cx + r01 * cy + r02 * cz + tx;
        const rx: number = a00 * hx + a01 * hy + a02 * hz;
        const epsX: number = 8 * Number.EPSILON * (Math.abs(wx) + rx + absTx + 1);
        if (wx + rx + epsX <= left || wx - rx - epsX >= right) continue;
        const wy: number = r10 * cx + r11 * cy + r12 * cz + ty;
        const ry: number = a10 * hx + a11 * hy + a12 * hz;
        const epsY: number = 8 * Number.EPSILON * (Math.abs(wy) + ry + absTy + 1);
        if (wy + ry + epsY <= bottom || wy - ry - epsY >= top) continue;
      }
      if (node.count > 0) {
        const end: number = node.start + node.count;
        for (let i: number = node.start; i < end; ++i) {
          const entry: IPreparedEntry = entries[order[i]!]!;
          const { min, max } = entry.bounds(toWall);
          const pad: number = entry.pad;
          if (min.x - pad < right && max.x + pad > left && min.y - pad < top && max.y + pad > bottom)
            matched.push(entry.index);
        }
      } else {
        stack.push(node.right, node.left);
      }
    }
    if (matched.length > 1) matched.sort((a, b) => a - b);
    return matched.map((idx) => entries[idx]!.solid);
  };

  function buildNode(start: number, count: number): number {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    let cMinX: number = Infinity;
    let cMinY: number = Infinity;
    let cMinZ: number = Infinity;
    let cMaxX: number = -Infinity;
    let cMaxY: number = -Infinity;
    let cMaxZ: number = -Infinity;
    for (let i: number = start; i < start + count; ++i) {
      const e: IPreparedEntry = entries[order[i]!]!;
      if (e.minX < minX) minX = e.minX;
      if (e.minY < minY) minY = e.minY;
      if (e.minZ < minZ) minZ = e.minZ;
      if (e.maxX > maxX) maxX = e.maxX;
      if (e.maxY > maxY) maxY = e.maxY;
      if (e.maxZ > maxZ) maxZ = e.maxZ;
      if (e.cx < cMinX) cMinX = e.cx;
      if (e.cy < cMinY) cMinY = e.cy;
      if (e.cz < cMinZ) cMinZ = e.cz;
      if (e.cx > cMaxX) cMaxX = e.cx;
      if (e.cy > cMaxY) cMaxY = e.cy;
      if (e.cz > cMaxZ) cMaxZ = e.cz;
    }
    const finite: boolean =
      Math.abs(minX) < Infinity &&
      Math.abs(minY) < Infinity &&
      Math.abs(minZ) < Infinity &&
      Math.abs(maxX) < Infinity &&
      Math.abs(maxY) < Infinity &&
      Math.abs(maxZ) < Infinity;
    const nodeIndex: number = nodes.length;
    if (count <= LEAF_LIMIT || !finite) {
      nodes.push({ minX, minY, minZ, maxX, maxY, maxZ, finite, left: -1, right: -1, start, count });
      return nodeIndex;
    }
    const spanX: number = cMaxX - cMinX;
    const spanY: number = cMaxY - cMinY;
    const spanZ: number = cMaxZ - cMinZ;
    const axis: 0 | 1 | 2 =
      spanX >= spanY && spanX >= spanZ ? 0 : spanY >= spanZ ? 1 : 2;
    const slice: number[] = order.slice(start, start + count);
    slice.sort((a, b) => {
      const ea: IPreparedEntry = entries[a]!;
      const eb: IPreparedEntry = entries[b]!;
      return axis === 0 ? ea.cx - eb.cx : axis === 1 ? ea.cy - eb.cy : ea.cz - eb.cz;
    });
    for (let i: number = 0; i < count; ++i) order[start + i] = slice[i]!;
    const half: number = count >> 1;
    nodes.push({ minX, minY, minZ, maxX, maxY, maxZ, finite, left: -1, right: -1, start: 0, count: 0 });
    const left: number = buildNode(start, half);
    const right: number = buildNode(start + half, count - half);
    nodes[nodeIndex] = { minX, minY, minZ, maxX, maxY, maxZ, finite, left, right, start: 0, count: 0 };
    return nodeIndex;
  }
}
