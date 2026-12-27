import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_LIP_OPENING } from "./HUMAN_LIP_OPENING";
import type { IHumanJawRig } from "./IHumanJawRig";

/**
 * Prepare the paths of the lips as the jaw opens.
 *
 * Model the two free edges together by their centres and corners, as in Birkholz
 * 2013 (doi:10.1371/journal.pone.0060603).
 *
 * An opening turns the centre of the lower lip with the mandible and sinks it
 * past that turn, leaves the centre of the upper lip on the maxilla and moves
 * the corners by their shares of the lower lip's travel (`HUMAN_LIP_OPENING`).
 *
 * Each half-lip starts with the Hermite curve of `HUMAN_LIP_OPENING`.
 * Towards the corner the two rims come to share the corner's motion.
 * They retain their resting separation along the joined edge.
 *
 * ESTIMATE: narrowing is odd and linear in the lateral share.
 * What the lower lip sinks past the mandible changes linearly from the free
 * edge to the vermilion border and stays the same below it. The influence fades to nothing
 * by the subnasale and menton and over a half-width into each cheek, with zero end slopes.
 * These ranges do not model individual lip stiffness.
 *
 * Inputs use metres except for the mouth's dimensions in millimetres.
 * Include all skin in the path, even on the fixed maxilla. Write the
 * residual before the free lining follows its own rim. `near` names the lip of
 * a vertex off the rims. A vertex that it leaves out takes the side of the
 * contact line it lies on.
 */
export function prepareHumanLipOpening(
  mouth: IAutoMovieHumanOralAnatomy,
  sides: Int8Array,
  lipContact: (z: number) => number,
  positions: ArrayLike<number>,
  lining: Uint8Array,
  include: (v: number) => void,
  pivot: readonly number[] = [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000, 0],
  near: Int8Array = sides,
): (motion: IHumanJawRig.IMotion) => (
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
  const sampleDepthList: number[] = [];
  const sampleLateralList: number[] = [];
  const sampleCornerList: number[] = [];
  const rear: number = mouth.front - width;
  const low: number = mouth.menton[1];
  const high: number = mouth.subnasale;
  function fade(t: number): number {
    return 1 - AutoMovieGeometryUnitStepOperations.smoothstep(t);
  }
  for (let v: number = 0; v < sides.length; ++v) {
    if (lining[v]) continue;
    const y: number = 1000 * positions[3 * v + 1]!;
    if (y <= low || y >= high) continue;
    const x: number = 1000 * positions[3 * v]!;
    const z: number = 1000 * lateral(v);
    const lateralDistance: number = Math.abs(z);
    const radial: number = AutoMovieGeometryMath.hypot(
      Math.max(0, lateralDistance - width),
      Math.max(0, rear - x),
    ) / width;
    if (radial >= 1) continue;
    const contact: number = lipContact(z);
    const h: number = y - contact;
    const side: number = sides[v] !== 0 ? sides[v]! : near[v]!;
    const upper: boolean = side === 0 ? h >= 0 : side === 1;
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
    // Cubic Hermite from 0 at the centre, level, to 1 at the corner.
    const s: number = Math.abs(t);
    const corner: number =
      AutoMovieGeometryUnitStepOperations.smoothstep(s) +
      HUMAN_LIP_OPENING.slope * s * s * (s - 1);
    sampleSlot[v] = sampleWeightList.length;
    sampleUpperList.push(upper ? 1 : 0);
    sampleWeightList.push(fade(radial) * fade(extent));
    sampleLateralList.push(t);
    sampleCornerList.push(corner);
    // Depth below the free edge, one at the vermilion border.
    sampleDepthList.push(upper ? 0 : Math.min(1, Math.max(0, -h / height)));
    include(v);
  }
  const sampleUpper: Uint8Array = Uint8Array.from(sampleUpperList);
  const sampleWeight: Float64Array = Float64Array.from(sampleWeightList);
  const sampleDepth: Float64Array = Float64Array.from(sampleDepthList);
  const sampleLateral: Float64Array = Float64Array.from(sampleLateralList);
  const sampleCorner: Float64Array = Float64Array.from(sampleCornerList);
  const pivotX: number = pivot[0]!;
  const pivotY: number = pivot[1]!;
  const centreX: number = lowerCentre >= 0 ? positions[3 * lowerCentre]! : 0;
  const centreY: number = lowerCentre >= 0
    ? positions[3 * lowerCentre + 1]!
    : 0;
  type Apply = ReturnType<ReturnType<typeof prepareHumanLipOpening>>;
  return (motion: IHumanJawRig.IMotion): Apply => {
    const [retreat, fall]: AutoMovieVector3Tuple = motion.incisorShift;
    const { corner: [forward, up, outward], edge, border } = HUMAN_LIP_OPENING;
    const rad: number = (motion.flexion * Math.PI) / 180;
    const rotSin: number = AutoMovieGeometryMath.sin(rad);
    const rotCos: number = AutoMovieGeometryMath.cos(rad) - 1;
    const travel: number = AutoMovieGeometryMath.hypot(retreat, fall);
    /** Shift of the lower lip in the median plane, from its place. */
    function sink(
      x: number,
      y: number,
      depth: number,
    ): [forward: number, up: number] {
      // The mandible flexes about -Z through `pivot` and slides with its condyles.
      const rx: number = x - pivotX;
      const ry: number = y - pivotY;
      return [
        rx * rotCos + ry * rotSin + motion.residual[0] + travel * (edge[0] + depth * (border[0] - edge[0])),
        ry * rotCos - rx * rotSin + motion.residual[1] + travel * (edge[1] + depth * (border[1] - edge[1])),
      ];
    }
    const [lowerX, lowerY]: [number, number] = lowerCentre >= 0
      ? sink(centreX, centreY, 0)
      : [retreat, fall];
    const cornerX: number = forward * lowerX;
    const cornerY: number = up * lowerY;
    const cornerZ: number = outward *
      AutoMovieGeometryMath.hypot(lowerX, lowerY);
    // ESTIMATE from the unrounded vowels of Bonneau et al. (2009), Table 1.
    // doi:10.21437/Interspeech.2009-167. For the height B over the
    // corner distance, the open part falls as B - (B + 0.26) s³.
    // This is a speech contour. A wide gape stretches the full arc.
    // ESTIMATE: release the lateral contact between one and one and
    // a half times the combined height of the two vermilions.
    const gap: number = Math.max(0, -lowerY) * 1000;
    const height: number = gap / (2 * width);
    const contact: number = fade(
      Math.max(0, Math.min(1, 2 * (gap / (mouth.upper + mouth.lower) - 1))),
    );
    const spread: number = height > 0 ? (height + 0.26) / height : 0;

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
      const lateral: number = Math.abs(sampleLateral[slot]!);
      const arc: number = sampleCorner[slot]!;
      const speech: number = height > 0
        ? Math.min(1, spread * lateral * lateral * lateral)
        : arc;
      const c: number = arc + contact * (speech - arc);
      let dx: number;
      let dy: number;
      if (isUpper) {
        dx = c * cornerX;
        dy = c * cornerY;
      } else {
        const [baseX, baseY]: [number, number] = sink(
          rest[0]!,
          rest[1]!,
          sampleDepth[slot]!,
        );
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
