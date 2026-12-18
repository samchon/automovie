import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IGarmentTerm } from "../garment-newton/IGarmentTerm";
import type { IGarmentPair } from "./IGarmentPair";
import { prepareGarmentBarrier } from "./prepareGarmentBarrier";

/**
 * Resist the slip of the pairs in contact, with the normal force and the tangent
 * plane that they have now.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/FRICTION.h`,
 * `Compute_Friction_Basis`, `Compute_Friction_Potential`, its gradient and its
 * Hessian, with `f0_SF`, `f1_SF_Div_RelDXNorm` and `f2_SF_Term` of
 * `FRICTION_UTILS.h`. Nearly parallel edges have no friction. The force of the
 * barrier on each vertex is the normal force by that vertex's share of the
 * closest points, which gives the source's shares for every closest feature.
 *
 * @param start Positions from which slip counts.
 * @param slip Travel in metres over which friction grows to its full force, the
 *   source's `epsv` times the interval.
 */
export function prepareGarmentFriction(props: {
  positions: Float64Array;
  start: ArrayLike<number>;
  pairs: readonly IGarmentPair[];
  stiffness: number;
  activation: number;
  coefficient: number;
  slip: number;
}): IGarmentTerm {
  const { positions, start, pairs, stiffness, activation, coefficient, slip } = props;
  const barrier = prepareGarmentBarrier(activation);
  const grips: {
    vertices: readonly number[];
    shares: readonly number[];
    normal: readonly [number, number, number];
    force: number;
  }[] = [];
  if (coefficient > 0)
    for (const pair of pairs) {
      if (pair.parallel) continue;
      const pushes: Map<number, readonly [number, number, number]> = new Map();
      barrier.differentiate([pair], positions, (vertex, x, y, z): void => {
        pushes.set(vertex, [x, y, z]);
      });
      const total: [number, number, number] = [0, 0, 0];
      for (const vertex of pair.vertices.slice(0, pair.edges ? 2 : 1))
        for (const [k, value] of (pushes.get(vertex) ?? [0, 0, 0]).entries()) total[k]! += value;
      const size: number = Math.hypot(...total);
      if (!(size > 0)) continue;
      const vertices: readonly number[] = [...pushes.keys()];
      const normal = total.map((value) => value / size) as [number, number, number];
      grips.push({
        vertices,
        shares: vertices.map((vertex) => pushes.get(vertex)!
          .reduce((sum, value, k) => sum + value * normal[k]!, 0) / size),
        normal,
        force: coefficient * stiffness * size,
      });
    }

  /** The slip of one grip along its tangent plane, and its length. */
  function travel({ vertices, shares, normal }: (typeof grips)[number]): [number[], number] {
    const slide: number[] = [0, 1, 2].map((k) => vertices.reduce((sum, vertex, i) =>
      sum + shares[i]! * (positions[3 * vertex + k]! - start[3 * vertex + k]!), 0));
    const rise: number = slide.reduce((sum, value, k) => sum + value * normal[k]!, 0);
    const along: number[] = slide.map((value, k) => value - rise * normal[k]!);
    return [along, Math.hypot(...along)];
  }
  /** Force per metre of slip, `f1_SF_Div_RelDXNorm`. */
  const hold = (length: number): number =>
    length >= slip ? 1 / length : (2 * slip - length) / (slip * slip);

  const block: Float64Array = new Float64Array(9);
  return {
    energy: (): number => grips.reduce((sum, grip) => {
      const [, length] = travel(grip);
      return sum + grip.force * (length >= slip ? length
        : length * length * (slip - length / 3) / (slip * slip) + slip / 3);
    }, 0),
    force: (gradient): void => {
      for (const grip of grips) {
        const [along, length] = travel(grip);
        for (const [i, vertex] of grip.vertices.entries())
          for (let k: number = 0; k < 3; ++k)
            gradient[3 * vertex + k]! += grip.force * hold(length) * grip.shares[i]! * along[k]!;
      }
    },
    stiffen: (add): void => {
      for (const grip of grips) {
        const { vertices, shares, normal, force } = grip;
        const [along, length] = travel(grip);
        // Beyond the threshold the source drops the direction of slip, whose tangent is zero.
        const bend: number = length >= slip ? -1 / powBinary64(length, 3)
          : length > 0 ? -1 / (slip * slip * length) : 0;
        for (const [i, row] of vertices.entries())
          for (const [j, column] of vertices.entries()) {
            if (row < column) continue;
            for (let p: number = 0; p < 3; ++p)
              for (let q: number = 0; q < 3; ++q)
                block[3 * p + q] = force * shares[i]! * shares[j]! *
                  (hold(length) * ((p === q ? 1 : 0) - normal[p]! * normal[q]!) + bend * along[p]! * along[q]!);
            add(row, column, block);
          }
      }
    },
  };
}
