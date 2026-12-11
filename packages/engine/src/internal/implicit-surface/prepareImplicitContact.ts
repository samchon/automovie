import type {
  IAutoMovieImplicitRegion,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { compactField } from "./compactField";
import { evaluateHermiteField } from "./evaluateHermiteField";

/**
 * Prepare the contact projection of implicit skinning: posed vertices of one
 * region that another region's field invades move out onto the two fields'
 * crease, so the regions meet without crossing.
 *
 * Derived: Vaillant et al. 2013, sections 3 to 5. Each region's field rides
 * the bone that carries it rigidly. A vertex the union of the fields invades
 * marches out of the invading field and stops where the union's gradient
 * turns sharply, which is the crease `f_A = F`, `F` being the largest of the
 * other regions' fields: both regions' invaded vertices reach it from either
 * side.
 *
 * Own: a vertex of region A moves by Newton steps on
 * `d(x) = F(x) - f_A(x)` down to `max(d_rest, -c |grad d|)`, `d_rest` being
 * its value at rest and `c` the clearance. The crease alone separates the two
 * sides, so neither region's fitting error can carry one side across the
 * other; stopping `c` short of it, to first order, keeps the two
 * tessellations' chords apart while the regions still read as touching. A
 * vertex already past the crease at rest, as near a joint the two fields
 * share, holds its rest value instead, so the rest pose moves nothing and the
 * move grows continuously from zero. The result depends on the pose alone.
 *
 * @param input.clearance Each side's gap to the crease, metres.
 * @returns The projection of one pose: posed bones in the rest bones' order
 *   and the posed positions, giving the moved vertices and their posed
 *   displacements.
 */
export function prepareImplicitContact(input: {
  regions: readonly IAutoMovieImplicitRegion[];
  carriers: ArrayLike<number>;
  restBones: readonly IAutoMovieResolvedBone[];
  restPositions: ArrayLike<number>;
  vertexRegions: ArrayLike<number>;
  pairs: readonly (readonly [number, number])[];
  clearance: number;
}): (
  posedBones: readonly IAutoMovieResolvedBone[],
  positions: ArrayLike<number>,
) => { vertices: Int32Array; shifts: Float64Array } {
  const { regions, carriers, restBones, pairs, clearance } = input;
  if (!(clearance >= 0)) throw new Error("Implicit contact needs a nonnegative clearance.");
  const regionCount: number = regions.length;
  const members: number[][] = Array.from({ length: regionCount }, (): number[] => []);
  const partners: number[][] = Array.from({ length: regionCount }, (): number[] => []);
  for (const [a, b] of pairs) {
    if (a === b || a < 0 || b < 0 || a >= regionCount || b >= regionCount)
      throw new Error("Implicit contact pairs need two distinct regions.");
    partners[a]!.push(b);
    partners[b]!.push(a);
  }
  for (let v: number = 0; v < input.vertexRegions.length; ++v) {
    const region: number = input.vertexRegions[v]!;
    if (region >= 0 && partners[region]!.length > 0) members[region]!.push(v);
  }
  const lists: Int32Array[] = members.map((list) => Int32Array.from(list));

  // The rigid carry of each region from rest to the pose, identity until the
  // first pose.
  const turns: IAutoMovieQuaternion[] = regions.map(() => ({ x: 0, y: 0, z: 0, w: 1 }));
  const shifts: Float64Array = new Float64Array(3 * regionCount);
  const posedBounds: Float64Array = new Float64Array(6 * regionCount);
  const gradient: Float64Array = new Float64Array(3);
  const slope: Float64Array = new Float64Array(1);

  /** Field of region `r` at posed `x`, its posed gradient into `out`. */
  const fieldAt = (r: number, x: number, y: number, z: number, out: Float64Array): number => {
    const q: IAutoMovieQuaternion = turns[r]!;
    // Back to rest: conj(q) (x - t).
    const px: number = x - shifts[3 * r]!;
    const py: number = y - shifts[3 * r + 1]!;
    const pz: number = z - shifts[3 * r + 2]!;
    rotate(-q.x, -q.y, -q.z, q.w, px, py, pz, point);
    const field: IAutoMovieImplicitRegion = regions[r]!;
    const radius: number = field.radius;
    const value: number = compactField(
      evaluateHermiteField(field, point[0]!, point[1]!, point[2]!, gradient),
      radius,
      slope,
    );
    rotate(q.x, q.y, q.z, q.w, gradient[0]!, gradient[1]!, gradient[2]!, out);
    out[0] = out[0]! * slope[0]!;
    out[1] = out[1]! * slope[0]!;
    out[2] = out[2]! * slope[0]!;
    return value;
  };
  const point: Float64Array = new Float64Array(3);
  const own: Float64Array = new Float64Array(3);
  const other: Float64Array = new Float64Array(3);

  /**
   * `d(x) = F(x) - f_self(x)` over the invading regions `by`, its gradient
   * into `out`.
   */
  const excess = (
    self: number,
    by: readonly number[],
    x: number,
    y: number,
    z: number,
    out: Float64Array,
  ): number => {
    let highest: number = -Infinity;
    for (const r of by) {
      const value: number = fieldAt(r, x, y, z, other);
      if (value > highest) {
        highest = value;
        out.set(other);
      }
    }
    const mine: number = fieldAt(self, x, y, z, own);
    out[0] = out[0]! - own[0]!;
    out[1] = out[1]! - own[1]!;
    out[2] = out[2]! - own[2]!;
    return highest - mine;
  };

  // Each vertex's excess at rest, over all its region's partners.
  const restExcess: Float64Array = new Float64Array(input.vertexRegions.length);
  const slopeOf: Float64Array = new Float64Array(3);
  lists.forEach((list: Int32Array, region: number): void => {
    for (const v of list)
      restExcess[v] = excess(
        region,
        partners[region]!,
        input.restPositions[3 * v]!,
        input.restPositions[3 * v + 1]!,
        input.restPositions[3 * v + 2]!,
        slopeOf,
      );
  });
  return (
    posedBones: readonly IAutoMovieResolvedBone[],
    positions: ArrayLike<number>,
  ) => {
    for (let r: number = 0; r < regionCount; ++r) {
      if (partners[r]!.length === 0) continue;
      const rest: IAutoMovieResolvedBone = restBones[carriers[r]!]!;
      const posed: IAutoMovieResolvedBone = posedBones[carriers[r]!]!;
      const q: IAutoMovieQuaternion = multiply(posed.worldRotation, conjugate(rest.worldRotation));
      turns[r] = q;
      rotate(q.x, q.y, q.z, q.w, rest.worldPosition.x, rest.worldPosition.y, rest.worldPosition.z, point);
      shifts[3 * r] = posed.worldPosition.x - point[0]!;
      shifts[3 * r + 1] = posed.worldPosition.y - point[1]!;
      shifts[3 * r + 2] = posed.worldPosition.z - point[2]!;
      const box: readonly number[] = regions[r]!.bounds;
      posedBounds.fill(Infinity, 6 * r, 6 * r + 3);
      posedBounds.fill(-Infinity, 6 * r + 3, 6 * r + 6);
      for (let corner: number = 0; corner < 8; ++corner) {
        rotate(
          q.x,
          q.y,
          q.z,
          q.w,
          box[corner & 1 ? 3 : 0]!,
          box[corner & 2 ? 4 : 1]!,
          box[corner & 4 ? 5 : 2]!,
          point,
        );
        for (let k: number = 0; k < 3; ++k) {
          const value: number = point[k]! + shifts[3 * r + k]!;
          posedBounds[6 * r + k] = Math.min(posedBounds[6 * r + k]!, value);
          posedBounds[6 * r + 3 + k] = Math.max(posedBounds[6 * r + 3 + k]!, value);
        }
      }
    }

    // Each vertex inside another paired region's posed bounds, with the
    // regions whose fields may invade it.
    const invaders: Map<number, number[]> = new Map();
    const overlap = (a: number, b: number): boolean => {
      for (let k: number = 0; k < 3; ++k)
        if (
          posedBounds[6 * a + 3 + k]! < posedBounds[6 * b + k]! ||
          posedBounds[6 * b + 3 + k]! < posedBounds[6 * a + k]!
        )
          return false;
      return true;
    };
    for (const [a, b] of pairs) {
      if (!overlap(a, b)) continue;
      for (const [self, by] of [
        [a, b],
        [b, a],
      ] as const)
        for (const v of lists[self]!) {
          let inside: boolean = true;
          for (let k: number = 0; k < 3 && inside; ++k) {
            const value: number = positions[3 * v + k]!;
            inside = value >= posedBounds[6 * by + k]! && value <= posedBounds[6 * by + 3 + k]!;
          }
          if (!inside) continue;
          const list: number[] | undefined = invaders.get(v);
          if (list === undefined) invaders.set(v, [by]);
          else list.push(by);
        }
    }

    const moved: number[] = [];
    const displacement: number[] = [];
    for (const [v, by] of invaders) {
      const self: number = input.vertexRegions[v]!;
      const rest: number = restExcess[v]!;
      const x0: number = positions[3 * v]!;
      const y0: number = positions[3 * v + 1]!;
      const z0: number = positions[3 * v + 2]!;
      let x: number = x0;
      let y: number = y0;
      let z: number = z0;
      for (let step: number = 0; step < ITERATIONS; ++step) {
        const d: number = excess(self, by, x, y, z, slopeOf);
        const gx: number = slopeOf[0]!;
        const gy: number = slopeOf[1]!;
        const gz: number = slopeOf[2]!;
        const norm2: number = gx * gx + gy * gy + gz * gz;
        if (!(norm2 > 0)) break;
        // Newton's step on d down to the larger of its rest value and
        // `clearance` short of the crease, at most the invading field's reach.
        const target: number = d - Math.max(rest, -clearance * Math.sqrt(norm2));
        if (!(target > 0)) break;
        let scale: number = target / norm2;
        const length: number = scale * Math.sqrt(norm2);
        const cap: number = Math.min(...by.map((r: number): number => regions[r]!.radius)) / 4;
        if (length > cap) scale *= cap / length;
        x -= scale * gx;
        y -= scale * gy;
        z -= scale * gz;
        if (scale * Math.sqrt(norm2) < CONVERGED) break;
      }
      if (x === x0 && y === y0 && z === z0) continue;
      moved.push(v);
      displacement.push(x - x0, y - y0, z - z0);
    }
    const order: number[] = moved.map((_, index: number): number => index).sort(
      (i: number, j: number): number => moved[i]! - moved[j]!,
    );
    const vertices: Int32Array = new Int32Array(order.length);
    const result: Float64Array = new Float64Array(3 * order.length);
    order.forEach((index: number, at: number): void => {
      vertices[at] = moved[index]!;
      result[3 * at] = displacement[3 * index]!;
      result[3 * at + 1] = displacement[3 * index + 1]!;
      result[3 * at + 2] = displacement[3 * index + 2]!;
    });
    return { vertices, shifts: result };
  };
}

/** Own: Newton converges in a few steps; the cap bounds a stall. */
const ITERATIONS: number = 24;

/** Own: a step below a micrometre ends the march. */
const CONVERGED: number = 1e-6;

function rotate(
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  px: number,
  py: number,
  pz: number,
  out: Float64Array,
): void {
  const tx: number = 2 * (qy * pz - qz * py);
  const ty: number = 2 * (qz * px - qx * pz);
  const tz: number = 2 * (qx * py - qy * px);
  out[0] = px + qw * tx + (qy * tz - qz * ty);
  out[1] = py + qw * ty + (qz * tx - qx * tz);
  out[2] = pz + qw * tz + (qx * ty - qy * tx);
}

function conjugate(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

function multiply(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}
