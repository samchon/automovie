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
 * ESTIMATE: narrowing is odd and linear in the lateral share. At wide
 * opening the lips turn into the corners, with a matching turn in the
 * adjacent cheek. Carry that turn through the thickness of the lip.
 * What the lower lip sinks past the mandible changes linearly from the free
 * edge to the vermilion border and stays the same below it. The influence fades to nothing
 * by the subnasale and menton and over a half-width into each cheek, with zero end slopes.
 * These ranges do not model individual lip stiffness.
 *
 * Inputs use metres except for the mouth's dimensions in millimetres.
 * Include all skin in the path, even on the fixed maxilla. Write the
 * residual before the free lining follows its own rim. `near` names the lip of
 * a vertex off the rims. A vertex that it leaves out takes the side of the
 * contact line it lies on. For a driven jaw, give the returned function
 * the flexion limit in degrees as well as the channel motion. Without
 * a limit the given motion is the full opening.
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
): (motion: IHumanJawRig.IMotion, flexionLimit?: number) => (
  v: number,
  rest: readonly number[],
  turned: readonly number[],
  soft: Float64Array,
) => void {
  let hasUpper: boolean = false;
  let lowerCentre: number = -1;
  let nearest: number = Infinity;
  let left: number = 0;
  let right: number = 0;
  for (let v: number = 0; v < sides.length; ++v) {
    if (sides[v] === 0) continue;
    const z: number = 1000 * positions[3 * v + 2]!;
    left = Math.min(left, z);
    right = Math.max(right, z);
    if (sides[v] === 1) hasUpper = true;
    else if (Math.abs(z) < nearest) {
      lowerCentre = v;
      nearest = Math.abs(z);
    }
  }
  // Speech measures use the whole span. Each half ends at its own
  // corner, even if the two sides sample the rim differently.
  const paired: boolean = lowerCentre >= 0 && hasUpper && left < 0 && right > 0;
  const width: number = paired ? (right - left) / 2 : mouth.width;
  const sampleSlot: Int32Array = new Int32Array(sides.length).fill(-1);
  const sampleUpperList: number[] = [];
  const sampleWeightList: number[] = [];
  const sampleDepthList: number[] = [];
  const sampleLateralList: number[] = [];
  const sampleCornerList: number[] = [];
  const sampleTurnList: number[] = [];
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
    const z: number = 1000 * positions[3 * v + 2]!;
    const span: number = paired ? (z < 0 ? -left : right) : width;
    const lateralDistance: number = Math.abs(z);
    const radial: number = AutoMovieGeometryMath.hypot(
      Math.max(0, lateralDistance - span),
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
    const t: number = Math.max(-1, Math.min(1, z / span));
    // At a wide gape each rim turns vertically into its corner.
    // Carry the turn through the cheek so averaging on either side
    // of the corner retains its direction. The new signed inset
    // d (1 - (1 - (d/r)²)²) is monotone with zero slope at d = 0
    // and rejoins the original field with unit slope at both ends.
    // ESTIMATE: keep the turn within the support of the oral transfer
    // (three cells of one and a half mucosal thicknesses) and out of
    // the inner half of the lip. The width must not grow with the jaw.
    const distance: number = span - lateralDistance;
    const radius: number = Math.min(span / 2, 4.5 * HUMAN_MOUTH_PRIOR_MUCOSA);
    let turn: number = 0;
    if (Math.abs(distance) < radius) {
      const u: number = distance / radius;
      const taper: number = 1 - u * u;
      // Shearing the rim sideways while leaving its immediate backing
      // stationary causes the intervening triangles to fold over. Move
      // the tissue together at the rim. ESTIMATE: half the lateral
      // displacement remains one radius away, before the common falloff.
      const vOff: number = offset / radius;
      turn = Math.sign(z) * distance * taper * taper / ((1 + vOff * vOff) * 1000);
    }
    // The jaw still carries the chin. Release just the corner pull
    // between the lower border and the fold below it, while retaining
    // the full turn and the median border sink down to the menton.
    // ESTIMATE: one lower vermilion height from the border to the fold.
    const pull: number = upper || offset <= height
      ? 1
      : fade(Math.min(1, (offset - height) / height));
    sampleTurnList.push(pull * turn);
    const s: number = Math.abs(t);
    const arc: number =
      AutoMovieGeometryUnitStepOperations.smoothstep(s) +
      HUMAN_LIP_OPENING.slope * s * s * (s - 1);
    // Only the free edges meet at a corner. By the vermilion border
    // the cheek takes half the pull, with zero slope across the
    // corner, so the sharp end of the arc cannot print on the chin.
    // The opening stretches both sides of the contact at once. Let
    // the strain fall linearly to zero at the border. At the corner
    // this gives the same vertical tangent on either side of the
    // contact for equal heights, while the joined point stays fixed.
    // Keep the sign for a lower vertex that sits above the contact:
    // it takes the edge sink but still has a distance from the seam.
    const depth: number = Math.min(1, Math.max(-1, -h / height));
    const rim: number = 1 - Math.abs(depth);
    const corner: number = arc * (1 - 0.5 * (1 - rim * rim) * arc);
    sampleSlot[v] = sampleWeightList.length;
    sampleUpperList.push(upper ? 1 : 0);
    sampleWeightList.push(fade(radial) * fade(extent));
    sampleLateralList.push(pull * t);
    sampleCornerList.push(pull * corner);
    sampleDepthList.push(depth);
    include(v);
  }
  const sampleUpper: Uint8Array = Uint8Array.from(sampleUpperList);
  const sampleWeight: Float64Array = Float64Array.from(sampleWeightList);
  const sampleDepth: Float64Array = Float64Array.from(sampleDepthList);
  const sampleLateral: Float64Array = Float64Array.from(sampleLateralList);
  const sampleCorner: Float64Array = Float64Array.from(sampleCornerList);
  const sampleTurn: Float64Array = Float64Array.from(sampleTurnList);
  const pivotX: number = pivot[0]!;
  const pivotY: number = pivot[1]!;
  const centreX: number = lowerCentre >= 0 ? positions[3 * lowerCentre]! : 0;
  const centreY: number = lowerCentre >= 0
    ? positions[3 * lowerCentre + 1]!
    : 0;
  type Apply = ReturnType<ReturnType<typeof prepareHumanLipOpening>>;
  return (motion: IHumanJawRig.IMotion, flexionLimit: number = motion.flexion): Apply => {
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
    // The corrective is linear in flexion. The turn reaches its
    // vertical tangent at the jaw limit. Reaching it at unit weight
    // would reverse the rim as the driver continues past one.
    const turn: number = motion.flexion > 0 && flexionLimit > motion.flexion
      ? (1 - contact) * motion.flexion / flexionLimit
      : 1 - contact;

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
      const depth: number = sampleDepth[slot]!;
      const lateral: number = sampleLateral[slot]!;
      let c: number = sampleCorner[slot]!;
      // The speech law describes contact between free edges. The
      // point at which they part would cut a ridge through the cheek
      // if carried to the border. Use the same quadratic release as
      // the free edge's turn, with no speech correction past it.
      if (contact > 0 && spread > 0 && Math.abs(depth) < 1) {
        const s: number = Math.abs(lateral);
        const rim: number = 1 - Math.abs(depth);
        const speech: number = Math.min(1, spread * s * s * s);
        c += contact * rim * rim * (speech - c);
      }
      let dx: number;
      let dy: number;
      if (isUpper) {
        dx = c * cornerX;
        dy = c * cornerY;
      } else {
        const [baseX, baseY]: [number, number] = sink(
          rest[0]!,
          rest[1]!,
          Math.max(0, depth),
        );
        dx = baseX + c * (cornerX - baseX);
        dy = baseY + c * (cornerY - baseY);
      }
      const dz: number = cornerZ * lateral + turn * sampleTurn[slot]!;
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
