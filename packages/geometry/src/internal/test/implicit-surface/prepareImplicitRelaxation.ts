import type { IImplicitRegionRings } from "./IImplicitRegionRings";

/**
 * Prepare the relaxation of one region's contact displacement over the
 * region's own skin.
 *
 * Derived: Vaillant et al. 2013, section 5. Projecting vertices one by one
 * leaves sharp features where a contact region meets the free skin, so the
 * paper smooths the mesh "at and around contact regions" with a weight that
 * is 1 at the vertices stopped at the contact and diffuses over the mesh
 * (equation 7), and interleaves the projection with a relaxation towards the
 * one-ring centroid that leaves the rest pose unchanged (equation 5).
 *
 * Own: the sweeps smooth the displacement instead of the position, so the
 * skinned surface's detail rides along unchanged and no displacement means no
 * motion.
 *
 * - Jacobi sweeps take each slot's uniform one-ring mean over the contact
 *   slots and `RINGS` rings of slots around them. Slots beyond the rings, and
 *   slots on the region's border, hold their displacement.
 * - A contact slot keeps at least its projected exit along its projected
 *   direction, the one-sided constraint `n . d >= |d0|` projected after each
 *   sweep as position-based dynamics projects an inequality (Müller et al.
 *   2007, section 3.3).
 * - No slot moves farther than `budget` allows, the projection's seam bound.
 *   A contact slot also moves no farther than its `reach`, the depth the
 *   projection allowed it, unless its exit is larger. Pushed past that depth,
 *   a vertex in a crease the partner's skin also crosses deeply moves through
 *   that skin.
 * - A triangle that the relaxation turns against the skinned pose while the
 *   projection did not, or whose edge stretches past the largest strain the
 *   projection gave the same triangles, returns its corners to the
 *   projection. The check repeats until no triangle fails, which ends at the
 *   projection itself at the latest.
 *
 * @param rings The region's welded interior surface.
 * @returns A relaxation of the projected `moved` vertices, their `shifts` and
 *   their `reach`, that appends every vertex it moves and its displacement.
 *   Its scratch is reset after each call, so calls are independent.
 */
export function prepareImplicitRelaxation(rings: IImplicitRegionRings): (
  positions: ArrayLike<number>,
  moved: readonly number[],
  shifts: readonly number[],
  reach: readonly number[],
  budget: (vertex: number) => number,
  vertices: number[],
  displacement: number[],
) => void {
  function dot(a: readonly number[], b: readonly number[]): number {
    return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  }

  const FREE: number = 0;
  const CONTACT: number = 1;
  const RING: number = 2;
  const HELD: number = 3;

  /**
   * Own: the rings around the contact slots that ease the displacement out,
   * and the Jacobi sweeps that settle it. The paper leaves both open ("a few
   * steps"). Ten sweeps carry the mean across the three rings several times
   * over. Measured on F1 v58 against the projection alone, these values remove
   * about a quarter of the crossing pairs and half the flipped triangles at 140
   * degrees of knee flexion, and add at most two pairs in any other pose.
   */
  const RINGS: number = 3;
  const SWEEPS: number = 10;

  const {
    vertices: members,
    slots,
    memberOffsets,
    members: slotMembers,
    neighbourOffsets,
    neighbours,
    faceOffsets,
    faces,
    corners,
    border,
  } = rings;
  const count: number = memberOffsets.length - 1;
  const state: Uint8Array = new Uint8Array(count);
  const base: Float64Array = new Float64Array(3 * count);
  const value: Float64Array = new Float64Array(3 * count);
  const next: Float64Array = new Float64Array(3 * count);
  const exit: Float64Array = new Float64Array(4 * count);
  const limit: Float64Array = new Float64Array(count);
  const seen: Uint8Array = new Uint8Array(corners.length / 3);
  const touched: number[] = [];
  const frontier: number[] = [];
  const grown: number[] = [];
  const live: number[] = [];
  const listed: number[] = [];

  const slotOf = (v: number): number => {
    let low: number = 0;
    let high: number = members.length - 1;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (members[middle]! < v) low = middle + 1;
      else high = middle;
    }
    return members[low] === v ? slots[low]! : -1;
  };
  const anchor = (s: number): number => slotMembers[memberOffsets[s]!]!;

  return (
    positions,
    moved,
    shifts,
    reach,
    budget,
    vertices,
    displacement,
  ): void => {
    for (let i: number = 0; i < moved.length; ++i) {
      const s: number = slotOf(moved[i]!);
      if (s < 0) {
        vertices.push(moved[i]!);
        displacement.push(shifts[3 * i]!, shifts[3 * i + 1]!, shifts[3 * i + 2]!);
        continue;
      }
      if (state[s] !== FREE) continue;
      const x: number = shifts[3 * i]!;
      const y: number = shifts[3 * i + 1]!;
      const z: number = shifts[3 * i + 2]!;
      const length: number = Math.hypot(x, y, z);
      state[s] = border[s] || !(length > 0) ? HELD : CONTACT;
      base[3 * s] = x;
      base[3 * s + 1] = y;
      base[3 * s + 2] = z;
      value[3 * s] = x;
      value[3 * s + 1] = y;
      value[3 * s + 2] = z;
      if (state[s] === CONTACT) {
        exit[4 * s] = x / length;
        exit[4 * s + 1] = y / length;
        exit[4 * s + 2] = z / length;
        exit[4 * s + 3] = length;
        // The exit may exceed the seam bound, the smallest over the partners
        // in contact, as the projection takes the largest over the invaders.
        limit[s] = Math.max(Math.min(budget(anchor(s)), reach[i]!), length);
        live.push(s);
      }
      touched.push(s);
      frontier.push(s);
    }
    if (touched.length === 0) return;

    for (let ring: number = 0; ring < RINGS; ++ring) {
      grown.length = 0;
      for (const s of frontier)
        for (let j: number = neighbourOffsets[s]!; j < neighbourOffsets[s + 1]!; ++j) {
          const m: number = neighbours[j]!;
          if (state[m] !== FREE) continue;
          state[m] = border[m] ? HELD : RING;
          if (state[m] === RING) {
            limit[m] = budget(anchor(m));
            live.push(m);
          }
          touched.push(m);
          grown.push(m);
        }
      frontier.length = 0;
      for (const s of grown) frontier.push(s);
    }

    for (let sweep: number = 0; sweep < SWEEPS; ++sweep) {
      for (const s of live) {
        const from: number = neighbourOffsets[s]!;
        const to: number = neighbourOffsets[s + 1]!;
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        for (let j: number = from; j < to; ++j) {
          const m: number = neighbours[j]!;
          x += value[3 * m]!;
          y += value[3 * m + 1]!;
          z += value[3 * m + 2]!;
        }
        // A live slot is off the border, so it has neighbours.
        x /= to - from;
        y /= to - from;
        z /= to - from;
        if (state[s] === CONTACT) {
          // Split along the exit: the normal part lies in [exit, limit], the
          // tangential part takes what the limit leaves.
          const nx: number = exit[4 * s]!;
          const ny: number = exit[4 * s + 1]!;
          const nz: number = exit[4 * s + 2]!;
          const along: number = x * nx + y * ny + z * nz;
          const normal: number = Math.min(
            Math.max(along, exit[4 * s + 3]!),
            limit[s]!,
          );
          let tx: number = x - along * nx;
          let ty: number = y - along * ny;
          let tz: number = z - along * nz;
          const room: number = Math.sqrt(
            Math.max(0, limit[s]! * limit[s]! - normal * normal),
          );
          const across: number = Math.hypot(tx, ty, tz);
          if (across > room) {
            const scale: number = room / across;
            tx *= scale;
            ty *= scale;
            tz *= scale;
          }
          x = normal * nx + tx;
          y = normal * ny + ty;
          z = normal * nz + tz;
        } else {
          const length: number = Math.hypot(x, y, z);
          if (length > limit[s]!) {
            const scale: number = limit[s]! / length;
            x *= scale;
            y *= scale;
            z *= scale;
          }
        }
        next[3 * s] = x;
        next[3 * s + 1] = y;
        next[3 * s + 2] = z;
      }
      for (const s of live) {
        value[3 * s] = next[3 * s]!;
        value[3 * s + 1] = next[3 * s + 1]!;
        value[3 * s + 2] = next[3 * s + 2]!;
      }
    }

    for (const s of touched)
      for (let j: number = faceOffsets[s]!; j < faceOffsets[s + 1]!; ++j) {
        const face: number = faces[j]!;
        if (seen[face]) continue;
        seen[face] = 1;
        listed.push(face);
      }
    let bound: number = 0;
    for (const face of listed) bound = Math.max(bound, strain(face, base));
    for (;;) {
      let reverted: boolean = false;
      for (const face of listed) {
        if (!folds(face) && !(strain(face, value) > bound)) continue;
        for (let k: number = 0; k < 3; ++k) {
          const c: number = corners[3 * face + k]!;
          if (
            value[3 * c] === base[3 * c] &&
            value[3 * c + 1] === base[3 * c + 1] &&
            value[3 * c + 2] === base[3 * c + 2]
          )
            continue;
          value[3 * c] = base[3 * c]!;
          value[3 * c + 1] = base[3 * c + 1]!;
          value[3 * c + 2] = base[3 * c + 2]!;
          reverted = true;
        }
      }
      if (!reverted) break;
    }

    for (const s of touched) {
      const x: number = value[3 * s]!;
      const y: number = value[3 * s + 1]!;
      const z: number = value[3 * s + 2]!;
      if (x !== 0 || y !== 0 || z !== 0)
        for (let j: number = memberOffsets[s]!; j < memberOffsets[s + 1]!; ++j) {
          vertices.push(slotMembers[j]!);
          displacement.push(x, y, z);
        }
      state[s] = FREE;
      base.fill(0, 3 * s, 3 * s + 3);
      value.fill(0, 3 * s, 3 * s + 3);
    }
    for (const face of listed) seen[face] = 0;
    touched.length = 0;
    frontier.length = 0;
    live.length = 0;
    listed.length = 0;

    /** The largest relative change of an edge from the skinned pose. */
    function strain(face: number, shift: Float64Array): number {
      let worst: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const a: number = corners[3 * face + k]!;
        const b: number = corners[3 * face + ((k + 1) % 3)]!;
        const pa: number = 3 * anchor(a);
        const pb: number = 3 * anchor(b);
        const ex: number = positions[pb]! - positions[pa]!;
        const ey: number = positions[pb + 1]! - positions[pa + 1]!;
        const ez: number = positions[pb + 2]! - positions[pa + 2]!;
        const skinned: number = Math.hypot(ex, ey, ez);
        if (!(skinned > 0)) continue;
        const stretched: number = Math.hypot(
          ex + shift[3 * b]! - shift[3 * a]!,
          ey + shift[3 * b + 1]! - shift[3 * a + 1]!,
          ez + shift[3 * b + 2]! - shift[3 * a + 2]!,
        );
        worst = Math.max(worst, Math.abs(stretched / skinned - 1));
      }
      return worst;
    }

    /** Whether the relaxation, unlike the projection, turns the face over. */
    function folds(face: number): boolean {
      const skinned: number[] = normal(face, null);
      return (
        dot(skinned, normal(face, value)) <= 0 &&
        dot(skinned, normal(face, base)) > 0
      );
    }

    function normal(face: number, shift: Float64Array | null): number[] {
      const point = (k: number, d: number): number => {
        const c: number = corners[3 * face + k]!;
        return positions[3 * anchor(c) + d]! + (shift?.[3 * c + d] ?? 0);
      };
      const ux: number = point(1, 0) - point(0, 0);
      const uy: number = point(1, 1) - point(0, 1);
      const uz: number = point(1, 2) - point(0, 2);
      const wx: number = point(2, 0) - point(0, 0);
      const wy: number = point(2, 1) - point(0, 1);
      const wz: number = point(2, 2) - point(0, 2);
      return [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    }
  };
}
