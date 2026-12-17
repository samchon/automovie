import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import type { IHumanJawRig } from "./IHumanJawRig";

/**
 * Prepare the common lip paths for speech and jaw opening.
 *
 * Use the carried central and corner displacements for speech. Model
 * the two free edges together, as in VocalTractLab's lip construction
 * (docs/sources/birkholz-2013-vocal-tract.md).
 *
 * Source: the registered HM08 jawOpen target at the central free edges
 * and both commissures (docs/sources/mpfb2-face-target-transfer.md).
 * Derived: the sagittal similarity mapping the lower centre's shift to
 * the incisor's travel also carries the upper centre and the corner.
 * Average both sides in one half-face frame for a symmetric opening.
 * Without a donor opening, interpolate from the fixed maxilla to the
 * moving mandible, meeting halfway at the commissures.
 *
 * ESTIMATE: use the lateral share of each resting half-lip as the
 * parameter of a rational quadratic. The two central controls share
 * one sagittal displacement. Narrowing is odd.
 * The lower lip turns through the jaw angle from the free edge to
 * the vermilion border. The influence fades to the donor by the subnasale
 * and menton and over a half-width into each cheek, with zero end slopes.
 * These ranges do not model individual lip stiffness.
 *
 * Inputs use metres except for the mouth's dimensions in millimetres.
 * Include all skin in the path, even on the fixed maxilla. Write the
 * residual before the free lining follows its own rim.
 */
export function prepareHumanLipOpening(
  mouth: IAutoMovieHumanOralAnatomy,
  sides: Int8Array,
  lipContact: (z: number) => number,
  positions: ArrayLike<number>,
  lining: Uint8Array,
  include: (v: number) => void,
  pivot: readonly number[] = [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000, 0],
): (
  motion: IHumanJawRig.IMotion,
  carried: Float64Array,
) => (
  v: number,
  rest: readonly number[],
  turned: readonly number[],
  soft: Float64Array,
) => void {
  let upperCentre: number = -1;
  let lowerCentre: number = -1;
  let left: number = -1;
  let right: number = -1;
  function lateral(v: number): number {
    return positions[3 * v + 2]!;
  }
  for (let v: number = 0; v < sides.length; ++v) {
    if (sides[v] === 0) continue;
    const z: number = lateral(v);
    if (left < 0 || z < lateral(left)) left = v;
    if (right < 0 || z > lateral(right)) right = v;
    if (sides[v] === 1) {
      if (upperCentre < 0 || Math.abs(z) < Math.abs(lateral(upperCentre)))
        upperCentre = v;
    } else if (lowerCentre < 0 || Math.abs(z) < Math.abs(lateral(lowerCentre)))
      lowerCentre = v;
  }

  const leftZ: number = left >= 0 ? lateral(left) : 0;
  const rightZ: number = right >= 0 ? lateral(right) : 0;
  const paired: boolean = lowerCentre >= 0 &&
    upperCentre >= 0 &&
    leftZ < 0 &&
    rightZ > 0;
  const width: number = paired ? 500 * (rightZ - leftZ) : mouth.width;
  // Derived: span the commissure tangent join over the single boundary rim
  // step immediately medial of the commissure so the cheek meets the corner
  // with a common tangent without flattening interior open-lip columns into
  // a horizontal pinch; capped at one mucosal thickness for sparse fixtures.
  let cornerStep: number = Infinity;
  if (paired) {
    const midZ: number = 500 * (leftZ + rightZ);
    for (let v: number = 0; v < sides.length; ++v) {
      if (sides[v] === 0) continue;
      const d: number = width - Math.abs(1000 * lateral(v) - midZ);
      if (d > 1e-4 && d < cornerStep) cornerStep = d;
    }
  }
  const transition: number = Math.min(
    width,
    HUMAN_MOUTH_PRIOR_MUCOSA,
    cornerStep,
  );
  const sampleSlot: Int32Array = new Int32Array(sides.length).fill(-1);
  const sampleUpperList: number[] = [];
  const sampleWeightList: number[] = [];
  const sampleLagList: number[] = [];
  const sampleLateralList: number[] = [];
  const sampleCornerList: number[] = [];
  const rear: number = mouth.front - width;
  const low: number = mouth.menton[1];
  const high: number = mouth.subnasale;
  function fade(t: number): number {
    return 1 - t * t * (3 - 2 * t);
  }
  for (let v: number = 0; v < sides.length; ++v) {
    if (lining[v]) continue;
    const y: number = 1000 * positions[3 * v + 1]!;
    if (y <= low || y >= high) continue;
    const x: number = 1000 * positions[3 * v]!;
    const z: number = 1000 * lateral(v);
    const lateralDistance: number = Math.abs(z);
    const radial: number = Math.hypot(
      Math.max(0, lateralDistance - width),
      Math.max(0, rear - x),
    ) / width;
    if (radial >= 1) continue;
    const contact: number = lipContact(z);
    const h: number = y - contact;
    const upper: boolean = sides[v] === 0 ? h >= 0 : sides[v] === 1;
    const height: number = upper ? mouth.upper : mouth.lower;
    const end: number = upper ? high - contact : contact - low;
    const offset: number = Math.abs(h);
    if (offset >= end) continue;
    const extent: number = offset <= height
      ? 0
      : (offset - height) / (end - height);
    const distance: number = Math.max(0, width - lateralDistance);
    const u: number = distance / transition;
    const t: number = u >= 1
      ? z / width
      : Math.sign(z) * (1 - (distance * u * (2 - u)) / width);
    // VocalTractLab elliptical lip contour (Birkholz 2013): open height
    // follows sqrt(1 - s^2), matching Luna's measured SKM_Face.dna lateral
    // opening (0.850 at s=0.5, 0.360 at s=0.94 vs 0.164 for the old rational
    // quadratic) while the Hermite corner blend keeps finite slope at s = 1.
    const s: number = Math.abs(t);
    const corner: number = 1 - Math.sqrt(Math.max(0, 1 - s * s));
    sampleSlot[v] = sampleWeightList.length;
    sampleUpperList.push(upper ? 1 : 0);
    sampleWeightList.push(fade(radial) * fade(extent));
    sampleLateralList.push(t);
    sampleCornerList.push(corner);
    // Fade the lower lip's soft-tissue lag smoothly to zero across the lower
    // vermilion height (`0 >= h >= -height`) so the sublabial hollow and chin
    // pad follow the exact rigid mandible turn about `pivot` with 0.000 mm
    // discrepancy against both the attached lower gum and rigid chin.
    sampleLagList.push(upper ? 1 : fade(Math.min(1, Math.max(0, -h / height))));
    include(v);
  }
  const sampleUpper: Uint8Array = Uint8Array.from(sampleUpperList);
  const sampleWeight: Float64Array = Float64Array.from(sampleWeightList);
  const sampleLag: Float64Array = Float64Array.from(sampleLagList);
  const sampleLateral: Float64Array = Float64Array.from(sampleLateralList);
  const sampleCorner: Float64Array = Float64Array.from(sampleCornerList);
  const pivotX: number = pivot[0]!;
  const pivotY: number = pivot[1]!;
  type Apply = ReturnType<ReturnType<typeof prepareHumanLipOpening>>;
  return (motion: IHumanJawRig.IMotion, carried: Float64Array): Apply => {
    const [retreat, fall]: AutoMovieVector3Tuple = motion.incisorShift;
    const opening: boolean = motion.channel === "jawOpen";
    // Measured lip-follow shares of the lower incisor's excursion under
    // `CTRL_expressions.jawOpen = 1` on MetaHuman SKM_Face.dna
    // (docs/sources/metahuman-face-rig.md): lower lip follows (0.927, 0.947),
    // upper lip pulls down (0, 0.045), commissures follow (0.521, 0.386) and
    // narrow inward by 0.054 of the incisor chord.
    const chord: number = Math.hypot(retreat, fall);
    let lowerX: number = opening ? 0.927 * retreat : retreat;
    let lowerY: number = opening ? 0.947 * fall : fall;
    let upperX: number = 0;
    let upperY: number = opening ? 0.045 * fall : 0;
    let cornerX: number = opening ? 0.521 * retreat : retreat / 2;
    let cornerY: number = opening ? 0.386 * fall : fall / 2;
    let cornerZ: number = opening ? -0.054 * chord : 0;
    if (paired && !opening) {
      lowerX = carried[3 * lowerCentre]!;
      lowerY = carried[3 * lowerCentre + 1]!;
      upperX = carried[3 * upperCentre]!;
      upperY = carried[3 * upperCentre + 1]!;
      cornerX = (carried[3 * right]! + carried[3 * left]!) / 2;
      cornerY = (carried[3 * right + 1]! + carried[3 * left + 1]!) / 2;
      cornerZ = (carried[3 * right + 2]! - carried[3 * left + 2]!) / 2;
    }
    const rad: number = opening ? (motion.flexion * Math.PI) / 180 : 0;
    const rotSin: number = Math.sin(rad);
    const rotCos: number = Math.cos(rad) - 1;
    const upperDX: number = cornerX - upperX;
    const upperDY: number = cornerY - upperY;

    return (
      v: number,
      rest: readonly number[],
      turned: readonly number[],
      soft: Float64Array,
    ): void => {
      const slot: number = sampleSlot[v]!;
      if (slot < 0) return;
      const isUpper: boolean = sampleUpper[slot] === 1;
      const w: number = sampleWeight[slot]!;
      const c: number = sampleCorner[slot]!;
      let dx: number;
      let dy: number;
      if (isUpper) {
        dx = upperX + c * upperDX;
        dy = upperY + c * upperDY;
      } else {
        let baseX: number = lowerX;
        let baseY: number = lowerY;
        if (opening) {
          // Exact 2D rigid mandible rotation about `pivot` (-Z flexion): matches
          // `placeJaw(1)` on both X and Y regardless of chin protrusion (x - x_inc)
          // or sublabial height (y - y_inc), eliminating the vertical squish step
          // where the attached lower gum hands off to the chin pad.
          const rx: number = rest[0]! - pivotX;
          const ry: number = rest[1]! - pivotY;
          const rigidX: number = rx * rotCos + ry * rotSin;
          const rigidY: number = -rx * rotSin + ry * rotCos;
          const lag: number = sampleLag[slot]!;
          baseX = rigidX + lag * (lowerX - rigidX);
          baseY = rigidY + lag * (lowerY - rigidY);
        }
        dx = baseX + c * (cornerX - baseX);
        dy = baseY + c * (cornerY - baseY);
      }
      const dz: number = cornerZ * sampleLateral[slot]!;
      const i: number = 3 * v;
      const r0: number = rest[0]! + dx - turned[0]!;
      const r1: number = rest[1]! + dy - turned[1]!;
      const r2: number = rest[2]! + dz - turned[2]!;
      soft[i] = soft[i]! + w * (r0 - soft[i]!);
      soft[i + 1] = soft[i + 1]! + w * (r1 - soft[i + 1]!);
      soft[i + 2] = soft[i + 2]! + w * (r2 - soft[i + 2]!);
    };
  };
}
