import type { AutoMovieSkinJoint } from "@automovie/interface";

import { HUMAN_BODY_MATCH_COSINE } from "../body-weights/HUMAN_BODY_MATCH_COSINE";

/**
 * The donor displacement was trained with the donor's own deltoid weights.
 * Reduce its influence where the relaxed humerus and chest share the turn.
 * Four times the product of their masses peaks at one for an equal split.
 * Both masses are dimensionless. Two e-folds at equal sharing give the
 * exponent -2 * 4 * overlap. Before the distal taper, the F1 right shoulder mixed
 * region, reversed normals at 10/15/45/90/135 degrees fell from
 * 1/0/0/33/672 without attenuation to 0/0/0/4/15 with it. This measures
 * the shared band only. It does not establish clearance of the whole arm.
 *
 * At a folded shoulder or hip the closest triangle can lie on the opposing
 * wall. Preserve the weight transfer's accepted normal cone, then fade
 * with a cubic of zero endpoint slope in normalized cosine down to zero
 * at grazing incidence. Only apply this directional
 * confidence to the mass carried by the trunk and proximal limbs.
 */
export function prepareJointCorrectiveConfidence(
  palette: readonly AutoMovieSkinJoint[],
  slots: ArrayLike<number>,
  weights: ArrayLike<number>,
  stride: number,
  normals: ArrayLike<number>,
  donor: Float64Array,
): (vertex: number, corners: Int32Array, shares: Float64Array) => number {
  const groups: Uint8Array = new Uint8Array(palette.length);
  for (let i: number = 0; i < palette.length; ++i) {
    const name = palette[i]!;
    if (name.startsWith("rightUpperArm")) groups[i] = 1;
    else if (name.startsWith("leftUpperArm")) groups[i] = 2;
    else if (name === "rightShoulder") groups[i] = 3;
    else if (name === "leftShoulder") groups[i] = 4;
    else if (name === "chest" || name === "upperChest" || name === "spine")
      groups[i] = 5;
    else if (
      name === "hips" ||
      name.startsWith("leftUpperLeg") ||
      name.startsWith("rightUpperLeg")
    )
      groups[i] = 6;
  }
  const cosine2 = HUMAN_BODY_MATCH_COSINE * HUMAN_BODY_MATCH_COSINE;
  return (vertex, corners, shares): number => {
    const first = vertex * stride;
    let mass: number;
    let gain: number;
    const w0 = weights[first]!;
    if (w0 === 1) {
      if (groups[slots[first]!] === 0) return 1;
      mass = 1;
      gain = 1;
    } else {
      let pelvis = 0;
      let right = 0, left = 0, rightShoulder = 0, leftShoulder = 0, trunk = 0;
      const end = first + stride;
      for (let k = first; k < end; ++k) {
        const w = weights[k]!;
        if (w === 0) continue;
        switch (groups[slots[k]!]) {
          case 1: right += w; break;
          case 2: left += w; break;
          case 3: rightShoulder += w; break;
          case 4: leftShoulder += w; break;
          case 5: trunk += w; break;
          case 6: pelvis += w; break;
          default: break;
        }
      }
      mass = Math.min(1, right + left + rightShoulder + leftShoulder + trunk + pelvis);
      if (!mass) return 1;
      const overlap = armOverlap(right, trunk + rightShoulder) + armOverlap(left, trunk + leftShoulder);
      gain = overlap === 0 ? 1 : Math.exp(-8 * overlap);
    }
    const j0 = 3 * corners[0]!;
    const j1 = 3 * corners[1]!;
    const j2 = 3 * corners[2]!;
    const s0 = shares[0]!;
    const s1 = shares[1]!;
    const s2 = shares[2]!;
    const x = s0 * donor[j0]! + s1 * donor[j1]! + s2 * donor[j2]!;
    const y = s0 * donor[j0 + 1]! + s1 * donor[j1 + 1]! + s2 * donor[j2 + 1]!;
    const z = s0 * donor[j0 + 2]! + s1 * donor[j1 + 2]! + s2 * donor[j2 + 2]!;
    const j = 3 * vertex;
    const dot = x * normals[j]! + y * normals[j + 1]! + z * normals[j + 2]!;
    if (dot <= 0) return gain * (1 - mass);
    // Prepared skin normals are unit vectors. The barycentric sum isn't.
    const limit2 = cosine2 * (x * x + y * y + z * z);
    if (dot * dot >= limit2) return gain;
    const t = dot / Math.sqrt(limit2);
    return gain * (1 - mass * (1 - t * t * (3 - 2 * t)));
  };
}

/**
 * In the registered F1 90 and 135 degree views, the rear arm has a
 * transverse crease and the chest has a ledge beneath the axilla. At
 * either end the product has a nonzero slope against the constant gain
 * of an unmixed row. Multiply it by 1 - ((arm - carrier)/(arm + carrier))².
 * This factor is one with zero slope at equal shares. The resulting
 * overlap approaches zero quadratically at both ends of the blend.
 */
function armOverlap(arm: number, carrier: number): number {
  const product = arm * carrier;
  if (!product) return 0;
  const total = arm + carrier;
  return product * (4 * product / (total * total));
}
