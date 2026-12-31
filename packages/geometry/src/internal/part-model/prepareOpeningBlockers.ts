import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { upperSum } from "../shape-separation/upperSum";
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

/** Upper support of a node on one signed wall axis, including translation. */
function wallSupport(node: IBvhNode, x: number, y: number, z: number, shift: number): number {
  function term(coefficient: number, low: number, high: number): number {
    if (coefficient === 0) return 0;
    const endpoint: number = coefficient > 0 ? high : low;
    if (Math.abs(coefficient) === 1) return coefficient * endpoint;
    const product: number = coefficient * endpoint;
    // An unrepresentable endpoint cannot certify separation.
    return Math.abs(product) >= Number.MAX_VALUE ? Infinity : adjacentFloat64(product, true);
  }
  const xy: number = upperSum(term(x, node.minX, node.maxX), term(y, node.minY, node.maxY));
  return upperSum(upperSum(xy, term(z, node.minZ, node.maxZ)), shift);
}

/**
 * Share of a size that a node keeps free, above what the bounds of its solids may differ by.
 *
 * A solid's own bounds in the wall keep 1024 epsilons of the greatest of its coordinates there
 * and lie less than 300 from the exact ones. Such a coordinate is at most the shift of the wall
 * and the square root of three times the size of the solid in the world. The shift so needs
 * 1324 epsilons and the size 2300, and the matrix of the turn errs by less than 100 more. A
 * node that is left out then holds no solid that its own bounds would keep.
 */
const NODE_ROOM: number = 4096 * Number.EPSILON;

/** Keep the space solids that can meet the passage in XY, in declaration order. */
export function prepareOpeningBlockers(
  solids: readonly IAutoMoviePhysicalShape[],
): (
  opening: Pick<IAutoMovieGeometryPartSpaceCompiled.IOpening, "worldFrame" | "basePassage">,
) => readonly IAutoMoviePhysicalShape[] {
  const direct = solids.length <= LEAF_LIMIT ? solids.map((solid) => ({
    solid, bounds: preparePhysicalShapeBounds(solid, true), pad: radialPad(solid),
  })) : undefined;
  const entries: IPreparedEntry[] = direct ? [] : solids.map((solid, index): IPreparedEntry => {
    const snapshot: IAutoMoviePhysicalShape = { ...solid };
    const bounds = preparePhysicalShapeBounds(snapshot, true);
    const pad: number = radialPad(snapshot);
    const world = bounds(IDENTITY_RIGID);
    // A direct query composes the rotations before measuring the shape, and may
    // lose more than one step to gradual underflow.
    const { position } = snapshot.transform;
    const size: number = Math.max(Math.abs(position.x), Math.abs(position.y), Math.abs(position.z),
      -world.min.x, world.max.x, -world.min.y, world.max.y, -world.min.z, world.max.z);
    const margin: number = upperSum(pad, NODE_ROOM * size + 4096 * Number.MIN_VALUE);
    const minX: number = -upperSum(-world.min.x, margin);
    const minY: number = -upperSum(-world.min.y, margin);
    const minZ: number = -upperSum(-world.min.z, margin);
    const maxX: number = upperSum(world.max.x, margin);
    const maxY: number = upperSum(world.max.y, margin);
    const maxZ: number = upperSum(world.max.z, margin);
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
  if (entries.length > LEAF_LIMIT) buildNode(0, entries.length);
  const rotMatrix: Float64Array = new Float64Array(9);

  return ({ worldFrame, basePassage }) => {
    if (direct?.length === 0 || !basePassage.length) return [];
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

    if (direct) {
      const found: IAutoMoviePhysicalShape[] = [];
      for (const entry of direct)
        if (overlaps(entry)) found.push(entry.solid);
      return found;
    }

    function overlaps({ bounds, pad }: Pick<IPreparedEntry, "bounds" | "pad">): boolean {
      const { min, max } = bounds(toWall);
      return upperSum(-min.x, pad) > -right && upperSum(max.x, pad) > left &&
        upperSum(-min.y, pad) > -top && upperSum(max.y, pad) > bottom;
    }

    const rot = toWall.rotation;
    writeRotationMatrix(rotMatrix, rot.x, rot.y, rot.z, rot.w);
    const r00: number = rotMatrix[0]!;
    const r01: number = rotMatrix[1]!;
    const r02: number = rotMatrix[2]!;
    const r10: number = rotMatrix[3]!;
    const r11: number = rotMatrix[4]!;
    const r12: number = rotMatrix[5]!;

    const tx: number = toWall.position.x;
    const ty: number = toWall.position.y;
    // The bounds of a solid keep room for every coordinate of the shift, the depth included.
    const room: number = NODE_ROOM * Math.max(Math.abs(tx), Math.abs(ty), Math.abs(toWall.position.z));
    const positiveX: number = upperSum(tx, room);
    const negativeX: number = upperSum(-tx, room);
    const positiveY: number = upperSum(ty, room);
    const negativeY: number = upperSum(-ty, room);

    const matched: number[] = [];
    const stack: number[] = [0];
    while (stack.length > 0) {
      const node: IBvhNode = nodes[stack.pop()!]!;
      if (node.finite && (
        wallSupport(node, r00, r01, r02, positiveX) <= left ||
        wallSupport(node, -r00, -r01, -r02, negativeX) <= -right ||
        wallSupport(node, r10, r11, r12, positiveY) <= bottom ||
        wallSupport(node, -r10, -r11, -r12, negativeY) <= -top)) continue;
      if (node.count > 0) {
        const end: number = node.start + node.count;
        for (let i: number = node.start; i < end; ++i) {
          const entry: IPreparedEntry = entries[order[i]!]!;
          if (overlaps(entry)) matched.push(entry.index);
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
    // Keep both outward endpoints through the wall projection. A midpoint
    // and half-width can lose the original extent before cancellation.
    const node = {
      minX, minY, minZ, maxX, maxY, maxZ,
      finite, left: -1, right: -1, start, count,
    };
    const nodeIndex = nodes.push(node) - 1;
    if (count <= LEAF_LIMIT || !finite) return nodeIndex;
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
    const half: number = Math.floor(count / 2);
    node.count = 0;
    node.left = buildNode(start, half);
    node.right = buildNode(start + half, count - half);
    return nodeIndex;
  }
}

function radialPad(solid: IAutoMoviePhysicalShape): number {
  if (solid.kind !== "sphere" && solid.kind !== "capsule") return 0;
  return adjacentFloat64(solid.radius * ROUND_POLYGON_PAD_SHARE, true);
}
