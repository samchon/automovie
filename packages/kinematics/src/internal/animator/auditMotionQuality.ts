import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

const DEFAULT_UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DEFAULT_CORNERS: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }];
const DEFAULT_FOLLOW_WINDOWS: readonly number[] = [1, 2, 4, 8];

/**
 * Pure-kinematic motion quality audits: 4th-order finite-difference joint pop
 * detection, support-frame site corner slide measurement, and multi-scale
 * descendant-chain follow verification.
 *
 * All functions are stateless, deterministic, and independent of any specific
 * rig topology, body name, or action.
 *
 * @reference [Ajian-Motion](https://github.com/Ajian-Motion/ajian-motion/blob/main/movement/check.py): 4th-order finite-difference pop detector, foot-slide audit, and descendant rotation-follow check.
 */
export namespace auditMotionQuality {
  export function detectJointPops(
    positions: readonly IAutoMovieVector3[],
    options: detectJointPops.IOptions = {},
  ): detectJointPops.IResult {
  const n: number = positions.length;
  const residuals = new Float64Array(n);
  if (n < 5) {
    return { residuals, maxResidual: 0, pops: [] };
  }

  const minDisplacement: number = options.minDisplacement ?? 0.005;
  const ratioThreshold: number = options.ratioThreshold ?? 4.0;
  const windowRadius: number = Math.max(1, Math.floor(options.windowRadius ?? 7));
  const baselineFloor: number = options.baselineFloor ?? 1e-6;

  // 4th-order finite difference normalized by 1/6:
  // annihilates any degree <= 3 polynomial (smooth fast swings) and recovers exact
  // 1-frame impulse pop magnitude ||delta||.
  let maxResidual: number = 0;
  for (let i: number = 2; i <= n - 3; ++i) {
    const pm2: IAutoMovieVector3 = positions[i - 2]!;
    const pm1: IAutoMovieVector3 = positions[i - 1]!;
    const p0: IAutoMovieVector3 = positions[i]!;
    const pp1: IAutoMovieVector3 = positions[i + 1]!;
    const pp2: IAutoMovieVector3 = positions[i + 2]!;
    const dx: number = (-pm2.x + 4 * pm1.x - 6 * p0.x + 4 * pp1.x - pp2.x) / 6;
    const dy: number = (-pm2.y + 4 * pm1.y - 6 * p0.y + 4 * pp1.y - pp2.y) / 6;
    const dz: number = (-pm2.z + 4 * pm1.z - 6 * p0.z + 4 * pp1.z - pp2.z) / 6;
    const mag: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    residuals[i] = mag;
    if (mag > maxResidual) maxResidual = mag;
  }

  const pops: detectJointPops.IJointPop[] = [];
  const windowBuf: number[] = [];
  for (let i: number = 2; i <= n - 3; ++i) {
    const disp: number = residuals[i]!;
    if (disp < minDisplacement) continue;
    // Local peak suppression (avoids reporting the 4/6 side-lobes of a single pop).
    const left: number = residuals[i - 1]!;
    const right: number = residuals[i + 1]!;
    if (disp < left || disp < right) continue;
    if (disp === left && i > 2) continue;

    const lo: number = Math.max(2, i - windowRadius);
    const hi: number = Math.min(n - 3, i + windowRadius);
    windowBuf.length = 0;
    for (let j: number = lo; j <= hi; ++j) windowBuf.push(residuals[j]!);
    const baseline: number = median(windowBuf);
    const denom: number = baseline > baselineFloor ? baseline : baselineFloor;
    const ratio: number = disp / denom;
    if (ratio >= ratioThreshold) {
      pops.push({
        frame: i,
        displacement: disp,
        baseline,
        ratio,
      });
    }
  }

  return { residuals, maxResidual, pops };
}

export namespace detectJointPops {
  export interface IOptions {
    /** Minimum 4th-order displacement in metres to flag a pop (default `0.005`). */
    readonly minDisplacement?: number;
    /** Minimum ratio against the local sliding-window median baseline (default `4.0`). */
    readonly ratioThreshold?: number;
    /** Half-width in frames of the sliding median window on each side (default `7`). */
    readonly windowRadius?: number;
    /** Floor applied to the median baseline to avoid division by zero on smooth cubics (default `1e-6`). */
    readonly baselineFloor?: number;
  }

  export interface IJointPop {
    /** Frame index of the detected pop peak. */
    readonly frame: number;
    /** Normalized 4th-order finite-difference magnitude in metres. */
    readonly displacement: number;
    /** Local sliding-window median residual in metres. */
    readonly baseline: number;
    /** Ratio `displacement / max(baseline, baselineFloor)`. */
    readonly ratio: number;
  }

  export interface IResult {
    /** Per-frame normalized 4th-order finite-difference magnitudes (0 at 2-frame boundaries). */
    readonly residuals: Float64Array;
    /** Maximum residual across all interior frames. */
    readonly maxResidual: number;
    /** Detected local-peak joint pops exceeding both displacement and ratio thresholds. */
    readonly pops: readonly IJointPop[];
  }
}

/**
 * Measure horizontal slide of site corners in the support frame across planted spans.
 *
 * Accepts either site transforms already in the support frame, or world site transforms
 * paired with per-frame moving/rotating support transforms. Measuring across all site
 * corners catches both linear translation slip and in-place yaw scrubbing.
 */
export function measureFootSlide(
  samples: readonly (IAutoMovieRigidTransform | measureFootSlide.IWorldSample)[],
  plantSpans: readonly measureFootSlide.IPlantSpan[],
  options: measureFootSlide.IOptions = {},
): measureFootSlide.IResult {
  const corners: readonly IAutoMovieVector3[] =
    options.corners !== undefined && options.corners.length > 0
      ? options.corners
      : DEFAULT_CORNERS;
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(options.upAxis ?? DEFAULT_UP);
  const maxAllowedSlide: number = options.maxSlide ?? 0.005;
  const frameCount: number = samples.length;

  const spans: measureFootSlide.ISpanResult[] = [];
  const violations: measureFootSlide.ISpanResult[] = [];
  let maxSlide: number = 0;

  for (let s: number = 0; s < plantSpans.length; ++s) {
    const rawSpan = plantSpans[s]!;
    if (frameCount === 0) continue;
    const startFrame: number = Math.max(0, Math.min(frameCount - 1, Math.floor(rawSpan.startFrame)));
    const endFrame: number = Math.max(startFrame, Math.min(frameCount - 1, Math.floor(rawSpan.endFrame)));

    const startTf: IAutoMovieRigidTransform = siteInSupport(samples[startFrame]!);
    const anchors: IAutoMovieVector3[] = corners.map((c) => transformPoint(startTf, c));
    const prevPoints: IAutoMovieVector3[] = anchors.slice();

    let spanMaxDisp: number = 0;
    let totalPathSlip: number = 0;
    let worstFrame: number = startFrame;
    let worstCorner: number = 0;

    for (let f: number = startFrame + 1; f <= endFrame; ++f) {
      const tf: IAutoMovieRigidTransform = siteInSupport(samples[f]!);
      let frameMaxStep: number = 0;
      for (let c: number = 0; c < corners.length; ++c) {
        const pt: IAutoMovieVector3 = transformPoint(tf, corners[c]!);
        const disp: number = horizontalDistance(pt, anchors[c]!, up);
        if (disp > spanMaxDisp) {
          spanMaxDisp = disp;
          worstFrame = f;
          worstCorner = c;
        }
        const step: number = horizontalDistance(pt, prevPoints[c]!, up);
        if (step > frameMaxStep) frameMaxStep = step;
        prevPoints[c] = pt;
      }
      totalPathSlip += frameMaxStep;
    }

    const exceeded: boolean = spanMaxDisp > maxAllowedSlide;
    const entry: measureFootSlide.ISpanResult = {
      startFrame,
      endFrame,
      maxDisplacement: spanMaxDisp,
      totalPathSlip,
      worstFrame,
      worstCorner,
      exceeded,
    };
    spans.push(entry);
    if (spanMaxDisp > maxSlide) maxSlide = spanMaxDisp;
    if (exceeded) violations.push(entry);
  }

  return { maxSlide, spans, violations };
}

export namespace measureFootSlide {
  export interface IWorldSample {
    /** Site transform in world coordinates at this frame. */
    readonly siteWorld: IAutoMovieRigidTransform;
    /** Optional moving/rotating support transform in world coordinates (defaults to world identity). */
    readonly supportWorld?: IAutoMovieRigidTransform;
  }

  export interface IPlantSpan {
    /** Inclusive first frame index of the planted span. */
    readonly startFrame: number;
    /** Inclusive last frame index of the planted span. */
    readonly endFrame: number;
  }

  export interface IOptions {
    /** Site-local corner coordinates (e.g. sole patch corners; defaults to site origin). */
    readonly corners?: readonly IAutoMovieVector3[];
    /** Unit up normal of the support plane in support coordinates (default `{ x: 0, y: 1, z: 0 }`). */
    readonly upAxis?: IAutoMovieVector3;
    /** Maximum permitted horizontal slide in metres before flagging a violation (default `0.005`). */
    readonly maxSlide?: number;
  }

  export interface ISpanResult {
    readonly startFrame: number;
    readonly endFrame: number;
    /** Maximum horizontal displacement of any corner from its start-of-span anchor, metres. */
    readonly maxDisplacement: number;
    /** Sum of per-frame maximum corner horizontal step slips across the span, metres. */
    readonly totalPathSlip: number;
    readonly worstFrame: number;
    readonly worstCorner: number;
    readonly exceeded: boolean;
  }

  export interface IResult {
    readonly maxSlide: number;
    readonly spans: readonly ISpanResult[];
    readonly violations: readonly ISpanResult[];
  }
}

/**
 * Verify that a descendant chain link (such as digits under a palm, or a carried tool
 * under a wrist) follows its parent's world rotation across multi-scale windows without
 * spurious detachment.
 *
 * Computes parent-local relative orientation `q_rel(f) = inv(q_parent(f)) * q_child(f)`
 * and checks across each window stride `w` whether parent turns `Δθ_parent(f, w)`
 * induce large unfollowed relative drift `Δθ_rel(f, w)` (high detachment ratio).
 */
export function checkChildChainFollow(
  parentRotations: readonly IAutoMovieQuaternion[],
  childRotations: readonly IAutoMovieQuaternion[],
  options: checkChildChainFollow.IOptions = {},
): checkChildChainFollow.IResult {
  const n: number = Math.min(parentRotations.length, childRotations.length);
  if (n < 2) {
    return {
      maxRelativeDriftRad: 0,
      maxRelativeFromStartRad: 0,
      maxDetachmentRatio: 0,
      violations: [],
    };
  }

  const windows: readonly number[] =
    options.windows !== undefined && options.windows.length > 0
      ? options.windows
      : DEFAULT_FOLLOW_WINDOWS;
  const maxDriftRad: number = options.maxDriftRad ?? 0.15;
  const minParentTurnRad: number = options.minParentTurnRad ?? 0.05;
  const detachmentRatioThreshold: number = options.detachmentRatioThreshold ?? 0.5;

  const rel: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(n);
  for (let i: number = 0; i < n; ++i) {
    const p: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(parentRotations[i]!);
    const c: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(childRotations[i]!);
    rel[i] = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(p), c),
    );
  }

  let maxRelativeFromStartRad: number = 0;
  const rel0: IAutoMovieQuaternion = rel[0]!;
  for (let i: number = 1; i < n; ++i) {
    const dev: number = quatAngleBetween(rel0, rel[i]!);
    if (dev > maxRelativeFromStartRad) maxRelativeFromStartRad = dev;
  }

  let maxRelativeDriftRad: number = 0;
  let maxDetachmentRatio: number = 0;
  const violations: checkChildChainFollow.IFollowViolation[] = [];

  for (let wi: number = 0; wi < windows.length; ++wi) {
    const w: number = Math.floor(windows[wi]!);
    if (w < 1 || w >= n) continue;
    for (let f: number = 0; f + w < n; ++f) {
      const parentTurnRad: number = quatAngleBetween(parentRotations[f]!, parentRotations[f + w]!);
      const relativeDriftRad: number = quatAngleBetween(rel[f]!, rel[f + w]!);
      if (relativeDriftRad > maxRelativeDriftRad) maxRelativeDriftRad = relativeDriftRad;
      if (parentTurnRad < minParentTurnRad) continue;
      const detachmentRatio: number = relativeDriftRad / parentTurnRad;
      if (detachmentRatio > maxDetachmentRatio) maxDetachmentRatio = detachmentRatio;
      if (relativeDriftRad > maxDriftRad && detachmentRatio >= detachmentRatioThreshold) {
        violations.push({
          frame: f,
          window: w,
          parentTurnRad,
          relativeDriftRad,
          detachmentRatio,
        });
      }
    }
  }

  return {
    maxRelativeDriftRad,
    maxRelativeFromStartRad,
    maxDetachmentRatio,
    violations,
  };
}

export namespace checkChildChainFollow {
  export interface IOptions {
    /** Frame strides checked for multi-scale detachment (default `[1, 2, 4, 8]`). */
    readonly windows?: readonly number[];
    /** Maximum relative-orientation drift in radians allowed over a window when parent turns (default `0.15`). */
    readonly maxDriftRad?: number;
    /** Minimum parent world turn in radians over a window to evaluate detachment ratio (default `0.05`). */
    readonly minParentTurnRad?: number;
    /** Minimum ratio `relativeDriftRad / parentTurnRad` flagged as detachment (default `0.5`). */
    readonly detachmentRatioThreshold?: number;
  }

  export interface IFollowViolation {
    readonly frame: number;
    readonly window: number;
    readonly parentTurnRad: number;
    readonly relativeDriftRad: number;
    readonly detachmentRatio: number;
  }

  export interface IResult {
    readonly maxRelativeDriftRad: number;
    readonly maxRelativeFromStartRad: number;
    readonly maxDetachmentRatio: number;
    readonly violations: readonly IFollowViolation[];
  }
}
}

function siteInSupport(
  sample: IAutoMovieRigidTransform | auditMotionQuality.measureFootSlide.IWorldSample,
): IAutoMovieRigidTransform {
  if ("siteWorld" in sample) {
    if (sample.supportWorld === undefined) return sample.siteWorld;
    return AutoMovieGeometryRigidTransform.prepareCompose(
      AutoMovieGeometryRigidTransform.inverse(sample.supportWorld),
    )(sample.siteWorld);
  }
  return sample;
}

function transformPoint(
  tf: IAutoMovieRigidTransform,
  p: IAutoMovieVector3,
): IAutoMovieVector3 {
  const q: IAutoMovieQuaternion = tf.rotation;
  const tx: number = 2 * (q.y * p.z - q.z * p.y);
  const ty: number = 2 * (q.z * p.x - q.x * p.z);
  const tz: number = 2 * (q.x * p.y - q.y * p.x);
  return {
    x: tf.position.x + p.x + q.w * tx + q.y * tz - q.z * ty,
    y: tf.position.y + p.y + q.w * ty + q.z * tx - q.x * tz,
    z: tf.position.z + p.z + q.w * tz + q.x * ty - q.y * tx,
  };
}

function horizontalDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  upUnit: IAutoMovieVector3,
): number {
  const dx: number = a.x - b.x;
  const dy: number = a.y - b.y;
  const dz: number = a.z - b.z;
  const proj: number = dx * upUnit.x + dy * upUnit.y + dz * upUnit.z;
  const hx: number = dx - proj * upUnit.x;
  const hy: number = dy - proj * upUnit.y;
  const hz: number = dz - proj * upUnit.z;
  return Math.sqrt(hx * hx + hy * hy + hz * hz);
}

function quatAngleBetween(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const qa: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(a);
  const qb: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(b);
  // Relative quaternion inv(qa) * qb; atan2(||vec||, |w|) retains full binary64
  // precision near angle 0 (avoiding acos(1 - eps) ~ sqrt(2*eps) precision loss).
  const dx: number = qa.w * qb.x - qa.x * qb.w - qa.y * qb.z + qa.z * qb.y;
  const dy: number = qa.w * qb.y + qa.x * qb.z - qa.y * qb.w - qa.z * qb.x;
  const dz: number = qa.w * qb.z - qa.x * qb.y + qa.y * qb.x - qa.z * qb.w;
  const dw: number = qa.w * qb.w + qa.x * qb.x + qa.y * qb.y + qa.z * qb.z;
  const vLen: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return 2 * AutoMovieGeometryMath.atan2(vLen, Math.abs(dw));
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  values.sort((a: number, b: number): number => a - b);
  const mid: number = values.length >>> 1;
  return (values.length & 1) === 1
    ? values[mid]!
    : 0.5 * (values[mid - 1]! + values[mid]!);
}
