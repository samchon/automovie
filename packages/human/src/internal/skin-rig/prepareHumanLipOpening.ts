import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { humanMouthContactAt } from "../head/mouth/humanMouthContactAt";
import type { IHumanJawRig } from "./IHumanJawRig";

/**
 * Set the opening's soft component relative to this person's jaw turn.
 *
 * Own, provisional on one rig. At full CTRL_expressions.jawOpen the
 * reference's lower central free edge follows the lower incisor within
 * 0.3 mm. The upper centre descends 5% of the incisor's fall. The corner
 * travels 55% of the incisor's retreat and 40% of its fall, gathering
 * inward by 9.5% of the fall. Compare the free edges and pt_tooth_lower
 * in the same head frame (docs/generalization.md, Mouth).
 *
 * ESTIMATE: the lowest even polynomial joining centre and corner makes
 * the opening symmetric and tangent to the midline normal. Narrowing is
 * odd. The lower lip turns through the jaw angle from the free edge to
 * the vermilion border. The influence fades to the donor by the subnasale
 * and menton and over a half-width into each cheek, with zero end slopes.
 * These ranges do not model individual lip stiffness.
 *
 * Inputs use metres except for the mouth's dimensions in millimetres.
 * Write the residual before the free lining follows its own rim.
 */
export function prepareHumanLipOpening(
  mouth: IAutoMovieHumanOralAnatomy,
  motion: IHumanJawRig.IMotion,
  sides: Int8Array,
): (v: number, rest: readonly number[], turned: readonly number[], soft: Float64Array) => void {
  const [retreat, fall] = motion.incisorShift;
  const tilt: number = Math.sin(motion.flexion * Math.PI / 180);
  function fade(t: number): number {
    return 1 - t * t * (3 - 2 * t);
  }
  return (v: number, rest: readonly number[], turned: readonly number[], soft: Float64Array): void => {
    const x: number = 1000 * rest[0]!;
    const z: number = 1000 * rest[2]!;
    const radial: number = Math.hypot(
      Math.max(0, Math.abs(z) - mouth.width),
      Math.max(0, mouth.front - mouth.width - x),
    ) / mouth.width;
    if (radial >= 1) return;
    const contact: number = humanMouthContactAt(mouth, z);
    const h: number = 1000 * rest[1]! - contact;
    const upper: boolean = sides[v] === 0 ? h >= 0 : sides[v] === 1;
    const height: number = upper ? mouth.upper : mouth.lower;
    const end: number = upper ? mouth.subnasale - contact : contact - mouth.menton[1];
    if (Math.abs(h) >= end) return;
    const extent: number = Math.abs(h) <= height ? 0 : (Math.abs(h) - height) / (end - height);
    const weight: number = fade(radial) * fade(extent);
    const t: number = Math.max(-1, Math.min(1, z / mouth.width));
    const corner: number = t * t;
    const centreX: number = upper ? 0 : retreat + tilt * Math.max(-height, h) / 1000;
    const centreY: number = upper ? 0.05 * fall : fall;
    const displacement: number[] = [
      centreX * (1 - corner) + 0.55 * retreat * corner,
      centreY * (1 - corner) + 0.4 * fall * corner,
      0.095 * fall * t,
    ];
    for (let k: number = 0; k < 3; ++k) {
      const i: number = 3 * v + k;
      const residual: number = rest[k]! + displacement[k]! - turned[k]!;
      soft[i] = soft[i]! + weight * (residual - soft[i]!);
    }
  };
}
