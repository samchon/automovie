import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";

import type { ISkirtFriction } from "./ISkirtFriction";

/**
 * Differentiate the regularized Coulomb potential at the observed
 * relative displacement, as in IPC Toolkit's smooth_friction_mollifier.
 * The stencil follows the same two material points through the step.
 * Return the negative tangential force and work lost per newton of
 * normal reaction. A common translation does no work.
 */
export function skirtContactDrag(
  law: ISkirtFriction, positions: Float64Array, indices: readonly number[], pair: Contact.ISupport,
) {
  const { from, to, start, distance, coefficient } = law;
  const { normal, cloth, wearer } = pair;
  function travel(axis: number): number {
    let delta = 0;
    for (let k: number = 0; k < 3; ++k) {
      const i = 3 * indices[3 * cloth.face + k]! + axis;
      const j = 3 * from.indices[3 * wearer.face + k]! + axis;
      delta += cloth.weights[k]! * (positions[i]! - start[i]!) -
        wearer.weights[k]! * (to.positions[j]! - from.positions[j]!);
    }
    return delta;
  }
  const dx = travel(0);
  const dy = travel(1);
  const dz = travel(2);
  const along = dx * normal.x + dy * normal.y + dz * normal.z;
  const x = dx - along * normal.x;
  const y = dy - along * normal.y;
  const z = dz - along * normal.z;
  const slip = Math.hypot(x, y, z);
  if (slip === 0) return { x: 0, y: 0, z: 0, work: 0 };
  const ratio = Math.min(1, slip / distance);
  const drag = coefficient * ratio * (2 - ratio);
  return {
    x: x / slip * drag,
    y: y / slip * drag,
    z: z / slip * drag,
    work: slip * drag,
  };
}
