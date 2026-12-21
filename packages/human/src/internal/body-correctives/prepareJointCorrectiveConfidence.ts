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
  const groups = palette.map((name) => {
    if (name.startsWith("rightUpperArm")) return 1;
    if (name.startsWith("leftUpperArm")) return 2;
    if (name === "rightShoulder") return 3;
    if (name === "leftShoulder") return 4;
    if (name === "chest" || name === "upperChest" || name === "spine") return 5;
    if (name === "hips" || name.startsWith("leftUpperLeg") || name.startsWith("rightUpperLeg"))
      return 6;
    return 0;
  });
  const cosine2 = HUMAN_BODY_MATCH_COSINE ** 2;
  return (vertex, corners, shares): number => {
    let pelvis = 0;
    let right = 0, left = 0, rightShoulder = 0, leftShoulder = 0, trunk = 0;
    const first = vertex * stride;
    for (let k = first; k < first + stride; ++k) {
      const w = weights[k]!;
      if (w === 0) continue;
      switch (groups[slots[k]!]) {
        case 1: right += w; break;
        case 2: left += w; break;
        case 3: rightShoulder += w; break;
        case 4: leftShoulder += w; break;
        case 5: trunk += w; break;
        case 6: pelvis += w; break;
        case 0: break;
      }
    }
    const overlap = armOverlap(right, trunk + rightShoulder) + armOverlap(left, trunk + leftShoulder);
    const mass = Math.min(1, right + left + rightShoulder + leftShoulder + trunk + pelvis);
    if (!mass) return 1;
    const gain = overlap === 0 ? 1 : Math.exp(-8 * overlap);
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < 3; ++i) {
      const j = 3 * corners[i]!;
      const share = shares[i]!;
      x += share * donor[j]!;
      y += share * donor[j + 1]!;
      z += share * donor[j + 2]!;
    }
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
 * The rear F1 90 and 135 degree views showed a transverse crease where
 * the last trunk influence disappeared. At that edge the linear product
 * has a nonzero slope against the constant gain of the pure humerus.
 * On the arm side only, taper by 1 - ((arm - carrier) / (arm + carrier))².
 * Its slope vanishes at equal shares and the product is quadratic as
 * carrier tends to zero. Leave the chest side and balanced gain intact.
 */
function armOverlap(arm: number, carrier: number): number {
  const product = arm * carrier;
  if (arm <= carrier || !product) return product;
  const total = arm + carrier;
  return product * (4 * product / (total * total));
}
