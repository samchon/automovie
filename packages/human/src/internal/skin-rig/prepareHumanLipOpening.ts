import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import type { IHumanJawRig } from "./IHumanJawRig";

/**
 * Set the opening's soft component relative to this person's jaw turn.
 *
 * Source: the registered HM08 jawOpen target at the central free edges
 * and both commissures (docs/sources/mpfb2-face-target-transfer.md).
 * Derived: the sagittal similarity mapping the lower centre's shift to
 * the incisor's travel also carries the upper centre and the corner.
 * Average both sides in one half-face frame for a symmetric opening.
 * Without a donor opening, interpolate from the fixed maxilla to the
 * moving mandible, meeting halfway at the commissures.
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
  lipContact: (z: number) => number,
  positions: ArrayLike<number>,
  carried: Float64Array,
): (v: number, rest: readonly number[], turned: readonly number[], soft: Float64Array) => void {
  const [retreat, fall] = motion.incisorShift;
  let upperCentre: number = -1;
  let lowerCentre: number = -1;
  let left: number = -1;
  let right: number = -1;
  const lateral = (v: number): number => positions[3 * v + 2]!;
  for (let v: number = 0; v < sides.length; ++v) {
    if (sides[v] === 0) continue;
    const z: number = lateral(v);
    if (left < 0 || z < lateral(left)) left = v;
    if (right < 0 || z > lateral(right)) right = v;
    if (sides[v] === 1) {
      if (upperCentre < 0 || Math.abs(z) < Math.abs(lateral(upperCentre))) upperCentre = v;
    } else if (lowerCentre < 0 || Math.abs(z) < Math.abs(lateral(lowerCentre))) lowerCentre = v;
  }
  let upperX: number = 0;
  let upperY: number = 0;
  let cornerX: number = retreat / 2;
  let cornerY: number = fall / 2;
  let cornerZ: number = 0;
  if (lowerCentre >= 0 && upperCentre >= 0 && lateral(left) < 0 && lateral(right) > 0) {
    const x: number = carried[3 * lowerCentre]!;
    const y: number = carried[3 * lowerCentre + 1]!;
    const length2: number = x * x + y * y;
    if (length2 > 0) {
      const a: number = (retreat * x + fall * y) / length2;
      const b: number = (fall * x - retreat * y) / length2;
      const u: number = carried[3 * upperCentre]!;
      const v: number = carried[3 * upperCentre + 1]!;
      upperX = a * u - b * v;
      upperY = b * u + a * v;
      const dx: number = (carried[3 * right]! + carried[3 * left]!) / 2;
      const dy: number = (carried[3 * right + 1]! + carried[3 * left + 1]!) / 2;
      cornerX = a * dx - b * dy;
      cornerY = b * dx + a * dy;
      cornerZ = Math.hypot(a, b) * (carried[3 * right + 2]! - carried[3 * left + 2]!) / 2;
    }
  }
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
    const contact: number = lipContact(z);
    const h: number = 1000 * rest[1]! - contact;
    const upper: boolean = sides[v] === 0 ? h >= 0 : sides[v] === 1;
    const height: number = upper ? mouth.upper : mouth.lower;
    const end: number = upper ? mouth.subnasale - contact : contact - mouth.menton[1];
    if (Math.abs(h) >= end) return;
    const extent: number = Math.abs(h) <= height ? 0 : (Math.abs(h) - height) / (end - height);
    const weight: number = fade(radial) * fade(extent);
    const t: number = Math.max(-1, Math.min(1, z / mouth.width));
    const corner: number = t * t;
    const centreX: number = upper ? upperX : retreat + tilt * Math.max(-height, h) / 1000;
    const centreY: number = upper ? upperY : fall;
    const displacement: number[] = [
      centreX * (1 - corner) + cornerX * corner,
      centreY * (1 - corner) + cornerY * corner,
      cornerZ * t,
    ];
    for (let k: number = 0; k < 3; ++k) {
      const i: number = 3 * v + k;
      const residual: number = rest[k]! + displacement[k]! - turned[k]!;
      soft[i] = soft[i]! + weight * (residual - soft[i]!);
    }
  };
}
