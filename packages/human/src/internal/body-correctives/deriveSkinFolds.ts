import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import type { IHumanAngleRange } from "../humanoid-rom/IHumanAngleRange";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import type { IHumanBone } from "../skin-rig/IHumanBone";

/**
 * Place the folds of a skin, one at each side to which a joint bends far enough to press
 * the skin together.
 *
 * A joint swings its bone about its two axes across the bone, each way as far as its range
 * goes from the rest pose. Where that is beyond the onset, a fold lies to that side as far
 * from the joint as the joint lies deep there, and reaches as far around that place. The
 * passes grow with the square of the number of edges in that reach, because a pass spreads
 * by the square of an edge.
 *
 * The backs of the knees, the armpits, the groins and the knuckles of a person follow from
 * this one law, and so do the hocks of a horse. No joint is known by its name.
 *
 * @param skin The skin, facing outward, metres.
 * @param rest The resolved bones of the rest pose.
 * @param bones The bones with their parents and ranges.
 * @param given Bones whose skin moves by a law of its own. They make no fold.
 * @returns The folds and the vertices inside them. A joint that meets no skin to a side
 *   has no fold there.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the plateau, the range of bend over
 *   which a fold sets in, and the passes on a mesh of its size, which `SPREAD` states free of that
 *   size. It lists the folds of one body by hand
 */
export function deriveSkinFolds(
  skin: { readonly positions: ArrayLike<number>; readonly indices: ArrayLike<number> },
  rest: readonly IAutoMovieResolvedBone[],
  bones: readonly Pick<IHumanBone, "bone" | "parent" | "constraint">[],
  joints: {
    readonly axes: Readonly<Partial<Record<string, IHumanJointAxes>>>;
    readonly rests: Readonly<Partial<Record<string, IHumanRestAngles>>>;
  },
  given: { has(bone: string): boolean },
): IAutoMovieMeshSkinCorrectives {
  const { positions, indices } = skin;
  const vertexCount: number = positions.length / 3;
  const cornerCount: number = indices.length;

  // Snapshot flat coordinates once and build a Y-sorted spatial index for exact
  // candidate pruning in `press` and certified outward pruning in `depthOf`.
  const posX: Float64Array = new Float64Array(vertexCount);
  const posY: Float64Array = new Float64Array(vertexCount);
  const posZ: Float64Array = new Float64Array(vertexCount);
  let finiteY: boolean = true;
  for (let v: number = 0; v < vertexCount; ++v) {
    const o: number = 3 * v;
    posX[v] = positions[o]!;
    const y: number = positions[o + 1]!;
    posY[v] = y;
    posZ[v] = positions[o + 2]!;
    if (!Number.isFinite(y)) finiteY = false;
  }
  const orderByY: Int32Array = new Int32Array(vertexCount);
  const sortedY: Float64Array = new Float64Array(vertexCount);
  if (finiteY && vertexCount > 0) {
    const order: number[] = Array.from({ length: vertexCount }, (_, v: number): number => v);
    order.sort((a: number, b: number): number => {
      const diff: number = posY[a]! - posY[b]!;
      return diff !== 0 ? diff : a - b;
    });
    for (let k: number = 0; k < vertexCount; ++k) {
      const v: number = order[k]!;
      orderByY[k] = v;
      sortedY[k] = posY[v]!;
    }
  }

  // Build one directed outgoing-corner CSR in a single topology scan of `indices`.
  // Each vertex's outgoing corners remain strictly ordered by global corner index
  // so `edgeAt` merges selected folds in exact global corner order.
  const cornerVertex: Int32Array = new Int32Array(cornerCount);
  const cornerStart: Int32Array = new Int32Array(vertexCount + 1);
  for (let i: number = 0; i < cornerCount; ++i) {
    const a: number = indices[i]!;
    cornerVertex[i] = a;
    ++cornerStart[a + 1]!;
  }
  for (let v: number = 0; v < vertexCount; ++v)
    cornerStart[v + 1]! += cornerStart[v]!;
  const cornerWrite: Int32Array = cornerStart.slice(0, vertexCount);
  const cornerIndex: Int32Array = new Int32Array(cornerCount);
  const cornerTarget: Int32Array = new Int32Array(cornerCount);
  const cornerLength: Float64Array = new Float64Array(cornerCount);
  cornerLength.fill(-1);
  for (let i: number = 0; i < cornerCount; ++i) {
    const a: number = cornerVertex[i]!;
    const b: number = cornerVertex[i % 3 === 2 ? i - 2 : i + 1]!;
    const slot: number = cornerWrite[a]!;
    cornerWrite[a] = slot + 1;
    cornerIndex[slot] = i;
    cornerTarget[slot] = b;
  }

  // Reusable binary min-heap scratch for k-way global-order corner merge.
  const heapSlot: Int32Array = new Int32Array(vertexCount);
  const heapEnd: Int32Array = new Int32Array(vertexCount);
  const heapKey: Int32Array = new Int32Array(vertexCount);

  const resolved: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    rest.map((one): [string, IAutoMovieResolvedBone] => [one.bone, one]),
  );
  const folds: IAutoMovieMeshSkinCorrectives.IFold[] = [];
  const moved: Uint8Array = new Uint8Array(vertexCount);
  for (const { bone, parent, constraint } of bones) {
    if (parent === null || constraint === null || given.has(bone)) continue;
    const { worldPosition: joint, worldRotation }: IAutoMovieResolvedBone =
      resolved.get(bone)!;
    const above: IAutoMovieResolvedBone = resolved.get(parent)!;
    const axes: IHumanJointAxes = joints.axes[bone] ?? DEFAULT_JOINT_AXES;
    // The line of the bone is its twist axis, on the side away from its parent.
    const line: IAutoMovieVector3 = Q.rotateVector(
      worldRotation,
      V.normalize(axes.twist),
    );
    const away: IAutoMovieVector3 = V.subtract(joint, above.worldPosition);
    const along: IAutoMovieVector3 = V.scale(line, V.dot(line, onward(bone) ?? away) < 0 ? -1 : 1);
    for (const name of ["flexion", "abduction"] as const) {
      const range: IHumanAngleRange | null = constraint[name];
      if (range === null) continue;
      const { sign = 1, neutral = 0 } = joints.rests[bone]?.[name] ?? {};
      const about: IAutoMovieVector3 = Q.rotateVector(
        worldRotation,
        V.normalize(axes[name]),
      );
      for (const end of [range.min, range.max]) {
        const turn: number = (sign * (end - neutral) * Math.PI) / 180;
        if (Math.abs(turn) <= ONSET) continue;
        const toward: IAutoMovieVector3 = V.scale(
          V.cross(about, along),
          Math.sign(turn),
        );
        if (V.length(toward) <= 0) continue;
        press(bone, parent, joint, along, V.normalize(toward));
      }
    }
  }
  let movedCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (moved[v] === 1) ++movedCount;
  const movedIndices: Uint32Array = new Uint32Array(movedCount);
  let movedAt: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (moved[v] === 1) movedIndices[movedAt++] = v;
  return {
    moved: movedIndices,
    folds,
  };

  /** The way from a joint to the middle of the joints that ride it. */
  function onward(bone: string): IAutoMovieVector3 | null {
    const riders: IAutoMovieVector3[] = bones
      .filter((one) => one.parent === bone && !given.has(one.bone))
      .map((one) => resolved.get(one.bone)!.worldPosition);
    return riders.length === 0
      ? null
      : V.subtract(V.mean(riders), resolved.get(bone)!.worldPosition);
  }

  /** Lay the fold where a bend to one side presses the skin. */
  function press(
    bone: string,
    parent: string,
    joint: IAutoMovieVector3,
    along: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): void {
    const depth: number = depthOf(joint, toward);
    if (depth <= 0 || depth === Infinity) return;
    const center: IAutoMovieVector3 = V.addScaled(joint, toward, depth);
    const inside: number[] = [];
    if (finiteY && Number.isFinite(center.y)) {
      const margin: number = depth * (1 + 1e-12);
      const lo: number = lowerBound(sortedY, center.y - margin);
      const hiY: number = center.y + margin;
      for (let k: number = lo; k < vertexCount && sortedY[k]! <= hiY; ++k) {
        const v: number = orderByY[k]!;
        if (
          Math.abs(posX[v]! - center.x) < depth &&
          Math.abs(posY[v]! - center.y) < depth &&
          Math.abs(posZ[v]! - center.z) < depth
        )
          inside.push(v);
      }
    } else {
      for (let v: number = 0; v < vertexCount; ++v)
        if (
          Math.abs(posX[v]! - center.x) < depth &&
          Math.abs(posY[v]! - center.y) < depth &&
          Math.abs(posZ[v]! - center.z) < depth
        )
          inside.push(v);
    }
    if (inside.length === 0) return;
    for (let i: number = 0; i < inside.length; ++i) moved[inside[i]!] = 1;
    const bent: IAutoMovieResolvedBone = resolved.get(bone)!;
    const ratio: number = depth / edgeAt(inside);
    folds.push({
      center,
      radius: { x: depth, y: depth, z: depth },
      plateau: PLATEAU,
      share: SHARE,
      passes: Math.max(1, Math.round(SPREAD * (ratio * ratio))),
      swings: [{
        bone,
        parent,
        axis: Q.rotateVector(Q.inverse(bent.worldRotation), along),
        toward: Q.rotateVector(
          Q.inverse(resolved.get(parent)!.worldRotation),
          toward,
        ),
      }],
      from: ONSET,
      to: WHOLE,
    });
  }

  /**
   * How deep a joint lies under the skin to one side: the breadth of the largest ball that
   * starts at the joint, lies to that side and holds no skin. In a round limb that is the
   * straight way to the skin. Where a limb leaves a trunk or a neck, the straight way runs on
   * through these, and the ball ends at the skin beside the joint.
   */
  function depthOf(joint: IAutoMovieVector3, toward: IAutoMovieVector3): number {
    const jx: number = joint.x;
    const jy: number = joint.y;
    const jz: number = joint.z;
    const tx: number = toward.x;
    const ty: number = toward.y;
    const tz: number = toward.z;
    let least: number = Infinity;
    if (finiteY && Number.isFinite(jy)) {
      const tBound: number = AutoMovieGeometryMath.hypot(tx, ty, tz) * (1 + 1e-12);
      let up: number = lowerBound(sortedY, jy);
      let down: number = up - 1;
      while (up < vertexCount || down >= 0) {
        const dyUp: number = up < vertexCount ? sortedY[up]! - jy : Infinity;
        const dyDown: number = down >= 0 ? jy - sortedY[down]! : Infinity;
        const nextDy: number = dyUp <= dyDown ? dyUp : dyDown;
        if (nextDy > least * tBound) break;
        const v: number = dyUp <= dyDown ? orderByY[up++]! : orderByY[down--]!;
        const wx: number = posX[v]! - jx;
        const wy: number = posY[v]! - jy;
        const wz: number = posZ[v]! - jz;
        const ahead: number = wx * tx + wy * ty + wz * tz;
        if (ahead > 0) {
          const candidate: number = (wx * wx + wy * wy + wz * wz) / ahead;
          if (candidate < least) least = candidate;
        }
      }
      return least;
    }
    for (let v: number = 0; v < vertexCount; ++v) {
      const wx: number = posX[v]! - jx;
      const wy: number = posY[v]! - jy;
      const wz: number = posZ[v]! - jz;
      const ahead: number = wx * tx + wy * ty + wz * tz;
      if (ahead > 0) {
        const candidate: number = (wx * wx + wy * wy + wz * wz) / ahead;
        if (candidate < least) least = candidate;
      }
    }
    return least;
  }

  /**
   * The mean length of the outgoing directed corners from `inside`, summed in
   * original global corner order via k-way min-heap merge.
   */
  function edgeAt(inside: readonly number[]): number {
    let heapSize: number = 0;
    for (let i: number = 0; i < inside.length; ++i) {
      const v: number = inside[i]!;
      const start: number = cornerStart[v]!;
      const end: number = cornerStart[v + 1]!;
      if (start === end) continue;
      let at: number = heapSize++;
      const key: number = cornerIndex[start]!;
      while (at > 0) {
        const parent: number = (at - 1) >> 1;
        if (heapKey[parent]! <= key) break;
        heapKey[at] = heapKey[parent]!;
        heapSlot[at] = heapSlot[parent]!;
        heapEnd[at] = heapEnd[parent]!;
        at = parent;
      }
      heapKey[at] = key;
      heapSlot[at] = start;
      heapEnd[at] = end;
    }
    let sum: number = 0;
    let count: number = 0;
    while (heapSize > 0) {
      const slot: number = heapSlot[0]!;
      const end: number = heapEnd[0]!;
      let len: number = cornerLength[slot]!;
      if (len < 0) {
        const a: number = cornerVertex[cornerIndex[slot]!]!;
        const b: number = cornerTarget[slot]!;
        len = AutoMovieGeometryMath.hypot(
          posX[a]! - posX[b]!,
          posY[a]! - posY[b]!,
          posZ[a]! - posZ[b]!,
        );
        cornerLength[slot] = len;
      }
      sum += len;
      ++count;
      const nextSlot: number = slot + 1;
      let moveSlot: number;
      let moveEnd: number;
      let moveKey: number;
      if (nextSlot < end) {
        moveSlot = nextSlot;
        moveEnd = end;
        moveKey = cornerIndex[nextSlot]!;
      } else {
        --heapSize;
        if (heapSize === 0) break;
        moveSlot = heapSlot[heapSize]!;
        moveEnd = heapEnd[heapSize]!;
        moveKey = heapKey[heapSize]!;
      }
      let at: number = 0;
      while (true) {
        const left: number = (at << 1) + 1;
        if (left >= heapSize) break;
        const right: number = left + 1;
        const child: number =
          right < heapSize && heapKey[right]! < heapKey[left]! ? right : left;
        if (moveKey <= heapKey[child]!) break;
        heapKey[at] = heapKey[child]!;
        heapSlot[at] = heapSlot[child]!;
        heapEnd[at] = heapEnd[child]!;
        at = child;
      }
      heapKey[at] = moveKey;
      heapSlot[at] = moveSlot;
      heapEnd[at] = moveEnd;
    }
    return count === 0 || sum === 0 ? Infinity : sum / count;
  }
}

/** Lowest index in sorted ascending `values` with `values[i] >= target`. */
function lowerBound(values: Float64Array, target: number): number {
  let lo: number = 0;
  let hi: number = values.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (values[mid]! < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Turn from rest at which the skin starts to press together, radians. */
const ONSET: number = 0.3;

/** Turn from rest at which it is pressed whole, radians. */
const WHOLE: number = 0.91;

/** Part of a fold's reach that takes its whole share. */
const PLATEAU: number = 0.38;

/** Share of the way to the neighbours' mean at the middle of a fold. */
const SHARE: number = 0.5;

/**
 * Passes over the square of the edges in a fold's reach. The source's 18 passes, on edges
 * of about one centimetre over its folds of about eight and a half.
 */
const SPREAD: number = 0.25;
