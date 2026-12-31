import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IJointTransform } from "./IJointTransform";
import type { ISkinBone } from "./ISkinBone";
import type { ISkinHoldRule } from "./ISkinHoldRule";
import { listHeldVertices } from "./listHeldVertices";
import { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareSkinBlend } from "./prepareSkinBlend";
import { restoreSkinOffset } from "./restoreSkinOffset";

/**
 * Prepare how a pose keeps the skin as near to its bones as it lies at rest.
 *
 * A blend of two turns swings a point about their joint. What lies far from the joint and
 * beside both bones, such as the flank under a raised arm, then moves out along an arc and away
 * from every bone that it follows: the known bulge of dual quaternions, and flesh that nothing
 * filled. Each point is drawn back towards its bones by how much farther from them it lies than
 * at rest. A point that came nearer is left alone, because a fold is no matter of distance.
 *
 * Its bones have to agree. The way back is the power mean of the excess over the bones, with
 * the shares of the blend. The caller halves the exponent 1 as often as it wants a bone that
 * the point has not left to hold the way back smaller. A joint without pieces, such as a skull
 * that nothing rides, counts as a bone that is not left.
 *
 * Calculated here is the nearest point on a few straight pieces for each bone of a blended
 * point (`listHeldVertices`). Nothing is iterated.
 *
 * @param mesh A skinned mesh.
 * @param bones The bones of its joints at rest.
 * @param rest The links at rest.
 * @param rule How far a point comes back where its bones disagree.
 * @returns The evaluator. It adds the way back at one pose to displacements that are zero, and
 *   returns the greatest distance by which a posed point stays short of it, as
 *   `restoreSkinOffset` limits the way back to rest.
 * @reference Kim and Han 2014, "Bulging-free dual quaternion skinning", Computer Animation and
 *   Virtual Worlds 25: the bulge and its repair after the blend. The law here is its own.
 */
export function prepareSkinHold(
  mesh: IAutoMovieMesh,
  bones: readonly ISkinBone[],
  rest: readonly IAutoMovieResolvedBone[],
  rule: ISkinHoldRule = {},
): (posed: readonly IAutoMovieResolvedBone[], offsets: Float64Array) => number {
  const halvings: number = rule.halvings ?? 0;
  const skin: IAutoMovieMeshSkin = mesh.skin!;
  const stride: number = skin.influences ?? 4;
  const pieces: ReadonlyMap<string, ISkinBone["pieces"]> = new Map(
    bones.map((one) => [one.joint, one.pieces]),
  );
  /** The pieces of each slot of the skin, six numbers each: where one starts and its way. */
  const lines: readonly Float64Array[] = skin.joints.map(
    (joint): Float64Array =>
      Float64Array.from(
        (pieces.get(joint) ?? []).flatMap(({ from, to }): number[] => [
          from.x,
          from.y,
          from.z,
          to.x - from.x,
          to.y - from.y,
          to.z - from.z,
        ]),
      ),
  );
  /** The nearest point on a slot's bones, written by `reach`. */
  const near: Float64Array = new Float64Array(3);

  // The points that several bones move, each with its bones.
  const held: number[] = [];
  const takes: number[] = [];
  const starts: number[] = [0];
  const slots: number[] = [];
  const shares: number[] = [];
  const kept: number[] = [];
  for (const { vertex: v, share } of listHeldVertices(skin, bones, rule)) {
    let sum: number = 0;
    for (let k: number = stride *
      v; k < stride * (v +
      1); ++k)
      sum += skin.weights[k]!;
    held.push(v);
    takes.push(share);
    for (let k: number = stride * v; k < stride * (v + 1); ++k) {
      if (skin.weights[k]! <= 0 || lines[skin.boneIndices[k]!]!.length === 0)
        continue;
      slots.push(skin.boneIndices[k]!);
      shares.push(skin.weights[k]! / sum);
      kept.push(
        reach(
          lines[skin.boneIndices[k]!]!,
          mesh.positions[3 * v]!,
          mesh.positions[3 * v + 1]!,
          mesh.positions[3 * v + 2]!,
        ),
      );
    }
    starts.push(slots.length);
  }

  if (!held.length) return () => 0;
  const transforms = prepareJointTransforms(skin.joints, rest);
  let joints: readonly IJointTransform[];
  const evaluate = prepareSkinBlend(mesh, rest, undefined,
    (posed) => (joints = transforms(posed)));
  const points: Float64Array = new Float64Array(mesh.positions.length);
  const matrices: Float64Array = new Float64Array(9 * held.length);

  return (posed, offsets): number => {
    let short: number = 0;
    evaluate(posed)(held, matrices, points);
    for (let i: number = 0; i < held.length; ++i) {
      const o: number = 3 * held[i]!;
      const x: number = points[o]!;
      const y: number = points[o + 1]!;
      const z: number = points[o + 2]!;
      let mean: number = 0;
      let agreed: number = 0;
      let backX: number = 0;
      let backY: number = 0;
      let backZ: number = 0;
      for (let k: number = starts[i]!; k < starts[i + 1]!; ++k) {
        const { rotation: q, translation: t }: IJointTransform = joints![slots[k]!]!;
        // The point as this bone sees it, in the rest frame.
        const ax: number = x - t.x;
        const ay: number = y - t.y;
        const az: number = z - t.z;
        const ux: number = 2 * (q.z * ay - q.y * az);
        const uy: number = 2 * (q.x * az - q.z * ax);
        const uz: number = 2 * (q.y * ax - q.x * ay);
        const lx: number = ax + q.w * ux - q.y * uz + q.z * uy;
        const ly: number = ay + q.w * uy - q.z * ux + q.x * uz;
        const lz: number = az + q.w * uz - q.x * uy + q.y * ux;
        const now: number = reach(lines[slots[k]!]!, lx, ly, lz);
        const excess: number = now - kept[k]!;
        if (excess <= 0) continue;
        mean += shares[k]! * excess;
        let root: number = excess;
        for (let n: number = 0; n < halvings; ++n) root = Math.sqrt(root);
        agreed += shares[k]! * root;
        const share: number = (shares[k]! * excess) / now;
        const wx: number = share * (lx - near[0]!);
        const wy: number = share * (ly - near[1]!);
        const wz: number = share * (lz - near[2]!);
        const tx: number = 2 * (q.y * wz - q.z * wy);
        const ty: number = 2 * (q.z * wx - q.x * wz);
        const tz: number = 2 * (q.x * wy - q.y * wx);
        backX += wx + q.w * tx + q.y * tz - q.z * ty;
        backY += wy + q.w * ty + q.z * tx - q.x * tz;
        backZ += wz + q.w * tz + q.x * ty - q.y * tx;
      }
      if (mean <= 0) continue;
      // Squaring undoes each halved exponent.
      for (let n: number = 0; n < halvings; ++n) agreed *= agreed;
      const whole: number = (-takes[i]! * agreed) / mean;
      short = Math.max(short, restoreSkinOffset(
        matrices,
        9 * i,
        whole * backX,
        whole * backY,
        whole * backZ,
        offsets,
        o,
      ));
    }
    return short;
  };

  /** The distance of a point from some pieces, whose nearest point goes to `near`. */
  function reach(line: Float64Array, x: number, y: number, z: number): number {
    let least: number = Infinity;
    for (let p: number = 0; p < line.length; p += 6) {
      const dx: number = line[p + 3]!;
      const dy: number = line[p + 4]!;
      const dz: number = line[p + 5]!;
      const scale = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      let along = 0;
      if (scale > 0) {
        const a = dx / scale, b = dy / scale, c = dz / scale;
        const dot = (x - line[p]!) * a + (y - line[p + 1]!) * b + (z - line[p + 2]!) * c;
        along = Math.min(1, Math.max(0, (dot / scale) / (a * a + b * b + c * c)));
      }
      const nx: number = line[p]! + along * dx;
      const ny: number = line[p + 1]! + along * dy;
      const nz: number = line[p + 2]! + along * dz;
      const away = hypotBinary64(x - nx, y - ny, z - nz);
      if (away >= least) continue;
      least = away;
      near[0] = nx;
      near[1] = ny;
      near[2] = nz;
    }
    return least;
  }
}
