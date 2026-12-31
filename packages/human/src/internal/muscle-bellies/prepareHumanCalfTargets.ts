import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieDrivenCurve,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { MIRROR_TOLERANCE } from "../body-correctives/MIRROR_TOLERANCE";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { prepareHumanTargetShape } from "../skin-rig/prepareHumanTargetShape";
import { reflectHumanShape } from "../skin-rig/reflectHumanShape";
import { HUMAN_CALF_BELLIES } from "./HUMAN_CALF_BELLIES";
import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";
import { prepareHumanCalfTransfer } from "./prepareHumanCalfTransfer";
import { rampBetween } from "./rampBetween";

/** Places along the shin where its extents are measured. */
const STATIONS: number = 24;

/** Share of the shin's length on either side of a station that it reads. */
const BAND: number = 0.042;

/** Existing radial search window in shin lengths, shared by both sampling and reflection. */
const REACH: number = 0.31;

/** Places between which the shin's skin follows the bellies. */
const [ANKLE, KNEE]: readonly [number, number] = [0.085, 0.94];

/**
 * Thicken the calf where its muscles shorten.
 *
 * The trained corrections hold what a bent elbow or knee does to its muscles.
 * They thin the calf by 3 to 4 % as the heel rises, where its muscles work
 * hardest. Each belly gives one morph target per leg, whose weight is the
 * product of its efforts over the ankle and the knee.
 *
 * A point of the skin takes a belly's lift by its distance from the belly's
 * middle in the limb's section, and moves away from the shin's axis. What the
 * bellies add in volume is taken from the skin around them, so a contraction
 * moves volume and adds none.
 *
 * @param skin The rest skin, its joints and optional clinical rest angles, in
 *   metres, +Z to the wearer's right, and the greatest error of a point that
 *   is allowed, metres.
 * @param shape The target reader of this rest surface.
 * @returns The targets, none on a leg without skin round its shin.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the binding of the lower leg
 *   and the fibres of the calf. Here each target is balanced by itself and carries the lift of
 *   full effort, so efforts scale it evenly
 */
export function prepareHumanCalfTargets(skin: {
  positions: ArrayLike<number>;
  normals: ArrayLike<number>;
  indices: ArrayLike<number>;
  jointPositions: ReadonlyMap<string, AutoMovieVector3Tuple>;
  restFrames?: Readonly<Partial<Record<string, IHumanRestAngles>>>;
  accuracy: number;
}, shape: ReturnType<typeof prepareHumanTargetShape> = prepareHumanTargetShape(
  skin,
), partners?: Int32Array): IAutoMovieMeshMorphTarget[] {
  const shift: Float64Array = new Float64Array(skin.positions.length);
  const pointIndex: Int32Array = new Int32Array(skin.positions.length / 3).fill(-1);
  const leftTargets: IAutoMovieMeshMorphTarget[] = legOf(
    skin,
    "left",
    shape,
    shift,
    pointIndex,
  );
  // Mirror left calf targets onto right when sagittal partners, joints and rest angles match.
  if (
    partners !== undefined &&
    partners.length === skin.positions.length / 3 &&
    canMirrorCalf(skin, partners, leftTargets)
  ) {
    const ankleRest: number = skin.restFrames?.rightFoot?.flexion?.neutral ?? 0;
    const reflected: (IAutoMovieMeshMorphTarget | undefined)[] = leftTargets.map(
      (target, idx): IAutoMovieMeshMorphTarget | undefined => {
        const mirrored = reflectHumanShape(target, partners);
        if (mirrored === undefined) return undefined;
        const belly: IHumanMuscleBelly = HUMAN_CALF_BELLIES[idx]!;
        const [far, near]: IHumanMuscleBelly["effort"] = belly.effort;
        return {
          name: `rightLowerLeg_${belly.name}`,
          ...mirrored,
          weight: {
            factors: [
              {
                coordinate: { of: "rightFoot", axis: "flexion" },
                curve: anchorEffortAtRest(far, ankleRest),
              },
              { coordinate: { of: "rightLowerLeg", axis: "flexion" }, curve: near },
            ],
          },
        };
      },
    );
    if (reflected.every((t): t is IAutoMovieMeshMorphTarget => t !== undefined)) {
      return [...leftTargets, ...reflected];
    }
  }
  return [...leftTargets, ...legOf(skin, "right", shape, shift, pointIndex)];
}

function canMirrorCalf(
  skin: Parameters<typeof prepareHumanCalfTargets>[0],
  partners: Int32Array,
  leftTargets: readonly IAutoMovieMeshMorphTarget[],
): boolean {
  const { jointPositions, positions, normals, restFrames } = skin;
  // An empty left side says nothing about skin on the right.
  if (!leftTargets.length) return false;
  for (const part of ["Foot", "LowerLeg", "Toes"] as const) {
    const l = jointPositions.get(`left${part}`);
    const r = jointPositions.get(`right${part}`);
    if (!l || !r) return false;
    if (l[0] !== r[0] || l[1] !== r[1] || l[2] !== -r[2]) return false;
  }
  const lRest: number = restFrames?.leftFoot?.flexion?.neutral ?? 0;
  const rRest: number = restFrames?.rightFoot?.flexion?.neutral ?? 0;
  if (Math.abs(lRest - rRest) > 1e-6) return false;
  // Station extrema and the flux integral also read rows that never
  // survive the sparse shift threshold. Check both sampling envelopes
  // against the reflected face fans supplied by pairHumanSides.
  const ankle = jointPositions.get("rightFoot")!;
  const knee = jointPositions.get("rightLowerLeg")!;
  const reach = REACH * AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(knee, ankle));
  const bottom = Math.min(ankle[1], knee[1]) - reach;
  const top = Math.max(ankle[1], knee[1]) + reach;
  const back = Math.min(ankle[0], knee[0]) - reach;
  const front = Math.max(ankle[0], knee[0]) + reach;
  const inner = Math.min(ankle[2], knee[2]) - reach;
  const outer = Math.max(ankle[2], knee[2]) + reach;
  for (let v = 0; v < partners.length; ++v) {
    const y = positions[3 * v + 1]!;
    if (y < bottom || y > top) continue;
    const x = positions[3 * v]!;
    const z = positions[3 * v + 2]!;
    if (x < back || x > front || z === 0 || Math.abs(z) < inner || Math.abs(z) > outer) continue;
    const other = partners[v]!;
    if (other < 0 || partners[other] !== v ||
      positions[3 * other] !== x || positions[3 * other + 1] !== y || positions[3 * other + 2] !== -z)
      return false;
  }
  for (const target of leftTargets) {
    const rows = target.indices;
    if (!rows) continue;
    for (let i: number = 0; i < rows.length; ++i) {
      const v: number = rows[i]!;
      const p: number = partners[v]!;
      if (p < 0 || partners[p] !== v) return false;
      const a: number = 3 * v;
      const b: number = 3 * p;
      if (
        Math.abs(normals[a]! - normals[b]!) > MIRROR_TOLERANCE ||
        Math.abs(normals[a + 1]! - normals[b + 1]!) > MIRROR_TOLERANCE ||
        Math.abs(normals[a + 2]! + normals[b + 2]!) > MIRROR_TOLERANCE
      ) {
        return false;
      }
    }
  }
  return true;
}

function legOf(
  skin: Parameters<typeof prepareHumanCalfTargets>[0],
  side: "left" | "right",
  shape: ReturnType<typeof prepareHumanTargetShape>,
  shift: Float64Array,
  pointIndex: Int32Array,
): IAutoMovieMeshMorphTarget[] {
  const { positions, indices, jointPositions }: typeof skin = skin;
  const sign: number = side === "right" ? 1 : -1;
  const ankle: AutoMovieVector3Tuple = jointPositions.get(`${side}Foot`)!;
  const knee: AutoMovieVector3Tuple = jointPositions.get(`${side}LowerLeg`)!;
  const toes: AutoMovieVector3Tuple = jointPositions.get(`${side}Toes`)!;
  const length: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(knee, ankle));
  const up: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(knee, ankle), 1 / length);
  const toe: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(toes, ankle);
  const ahead: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(toe, AutoMovieGeometrySolidVector.scale(up, AutoMovieGeometrySolidVector.dot(toe, up)));
  const front: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(ahead, 1 / AutoMovieGeometrySolidVector.norm(ahead));
  // +X forward crossed with +Y up is +Z, the right side's outside.
  const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.cross(front, up), sign);

  const ax: number = ankle[0];
  const ay: number = ankle[1];
  const az: number = ankle[2];
  const upx: number = up[0];
  const upy: number = up[1];
  const upz: number = up[2];
  const outx: number = out[0];
  const outy: number = out[1];
  const outz: number = out[2];
  const frx: number = front[0];
  const fry: number = front[1];
  const frz: number = front[2];
  const invLen: number = 1 / length;
  const maxR: number = REACH * length;
  const maxR2: number = maxR * maxR;
  const minY: number = Math.min(ay, knee[1]) - maxR;
  const maxY: number = Math.max(ay, knee[1]) + maxR;
  const vertexCount: number = positions.length / 3;

  const samples: ISample[] = [];
  for (let v: number = 0; v < vertexCount; ++v) {
    const o: number = 3 * v;
    const py: number = positions[o + 1]!;
    if (py < minY || py > maxY) continue;
    const pz: number = positions[o + 2]!;
    if (sign * pz <= 0) continue;
    const fx: number = positions[o]! - ax;
    const fy: number = py - ay;
    const fz: number = pz - az;
    const at: number = (fx * upx + fy * upy + fz * upz) * invLen;
    if (at < 0.015 || at > 1) continue;
    const x: number = fx * outx + fy * outy + fz * outz;
    const z: number = fx * frx + fy * fry + fz * frz;
    if (x * x + z * z > maxR2) continue;
    samples.push({ v, at, x, z });
  }

  const rawMeasured: (number[] | null)[] = new Array<number[] | null>(
    STATIONS + 1,
  ).fill(null);
  let validStations: number = 0;
  for (let i: number = 0; i <= STATIONS; ++i) {
    const at: number = Math.min(KNEE, Math.max(0.09, i / STATIONS));
    let x0: number = Infinity;
    let x1: number = -Infinity;
    let z0: number = Infinity;
    let z1: number = -Infinity;
    let found: boolean = false;
    for (let s: number = 0; s < samples.length; ++s) {
      const sample: ISample = samples[s]!;
      if (Math.abs(sample.at - at) > BAND) continue;
      found = true;
      if (sample.x < x0) x0 = sample.x;
      if (sample.x > x1) x1 = sample.x;
      if (sample.z < z0) z0 = sample.z;
      if (sample.z > z1) z1 = sample.z;
    }
    if (found && x1 > x0 && z1 > z0) {
      rawMeasured[i] = [
        (x0 + x1) / 2,
        (z0 + z1) / 2,
        (x1 - x0) / 2,
        (z1 - z0) / 2,
      ];
      ++validStations;
    }
  }
  if (validStations < 2) return [];
  const measured: number[][] = new Array<number[]>(STATIONS + 1);
  for (let i: number = 0; i <= STATIONS; ++i) {
    const own: number[] | null = rawMeasured[i]!;
    if (own !== null) {
      measured[i] = own;
      continue;
    }
    let lo: number = i - 1;
    while (lo >= 0 && rawMeasured[lo] === null) --lo;
    let hi: number = i + 1;
    while (hi <= STATIONS && rawMeasured[hi] === null) ++hi;
    if (lo < 0) measured[i] = rawMeasured[hi]!;
    else if (hi > STATIONS) measured[i] = rawMeasured[lo]!;
    else {
      const t: number = (i - lo) / (hi - lo);
      const a: number[] = rawMeasured[lo]!;
      const b: number[] = rawMeasured[hi]!;
      measured[i] = [
        a[0]! + t * (b[0]! - a[0]!),
        a[1]! + t * (b[1]! - a[1]!),
        a[2]! + t * (b[2]! - a[2]!),
        a[3]! + t * (b[3]! - a[3]!),
      ];
    }
  }
  const rows: number[][] = measured.map((row: number[], i: number): number[] =>
    row.map(
      (own: number, k: number): number =>
        0.5 * own +
        0.25 * ((measured[i - 1] ?? row)[k]! + (measured[i + 1] ?? row)[k]!),
    ),
  );

  const pointVerts: number[] = [];
  const points: IPoint[] = [];
  for (let s: number = 0; s < samples.length; ++s) {
    const { v, at, x, z } = samples[s]!;
    if (at <= ANKLE || at >= KNEE) continue;
    const f: number = Math.min(1, Math.max(0, at)) * STATIONS;
    const i: number = Math.min(STATIONS - 1, Math.floor(f));
    const frac: number = f - i;
    const r0: number[] = rows[i]!;
    const r1: number[] = rows[i + 1]!;
    const cx: number = r0[0]! + frac * (r1[0]! - r0[0]!);
    const cz: number = r0[1]! + frac * (r1[1]! - r0[1]!);
    const rx: number = r0[2]! + frac * (r1[2]! - r0[2]!);
    const rz: number = r0[3]! + frac * (r1[3]! - r0[3]!);
    const u: number = (x - cx) / rx;
    const w: number = (z - cz) / rz;
    const reach: number = Math.sqrt(u * u + w * w);
    if (reach < 0.2) continue;
    const a: number = u / reach;
    const b: number = w / reach;
    const edge: number = rampBetween(ANKLE, 0.24, at) *
      rampBetween(KNEE, 0.8, at);
    const height: number = (at - 0.38) / 0.24;
    pointIndex[v] = points.length;
    pointVerts.push(v);
    points.push({
      at,
      a,
      b,
      edge,
      extent: [rx, rz],
      flux: 0,
      lift: 0,
      balance:
        edge *
        Math.min(rx, rz) *
        rampBetween(0.82, -0.18, b) *
        (0.26 + 0.74 * AutoMovieGeometryMath.exp(-height * height)),
    });
  }

  // First-order change of the enclosed volume per metre of each point's lift.
  let whole: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const va: number = indices[t]!;
    const vb: number = indices[t + 1]!;
    const vc: number = indices[t + 2]!;
    const ia: number = pointIndex[va]!;
    const ib: number = pointIndex[vb]!;
    const ic: number = pointIndex[vc]!;
    if ((ia | ib | ic) < 0 && ia < 0 && ib < 0 && ic < 0) continue;
    const oa: number = 3 * va;
    const ob: number = 3 * vb;
    const oc: number = 3 * vc;
    const px: number = positions[oa]!;
    const py: number = positions[oa + 1]!;
    const pz: number = positions[oa + 2]!;
    const qx: number = positions[ob]! - px;
    const qy: number = positions[ob + 1]! - py;
    const qz: number = positions[ob + 2]! - pz;
    const rx: number = positions[oc]! - px;
    const ry: number = positions[oc + 1]! - py;
    const rz: number = positions[oc + 2]! - pz;
    const nx: number = qy * rz - qz * ry;
    const ny: number = qz * rx - qx * rz;
    const nz: number = qx * ry - qy * rx;
    const nDotOut: number = nx * outx + ny * outy + nz * outz;
    const nDotFront: number = nx * frx + ny * fry + nz * frz;
    if (ia >= 0) {
      const pt: IPoint = points[ia]!;
      const share: number = nDotOut * pt.a + nDotFront * pt.b;
      pt.flux += share;
      whole += share * pt.balance;
    }
    if (ib >= 0) {
      const pt: IPoint = points[ib]!;
      const share: number = nDotOut * pt.a + nDotFront * pt.b;
      pt.flux += share;
      whole += share * pt.balance;
    }
    if (ic >= 0) {
      const pt: IPoint = points[ic]!;
      const share: number = nDotOut * pt.a + nDotFront * pt.b;
      pt.flux += share;
      whole += share * pt.balance;
    }
  }
  for (let i: number = 0; i < pointVerts.length; ++i) pointIndex[pointVerts[i]!] = -1;
  if (whole <= 0) return [];

  const leastShift: number = leastHumanShift(skin.accuracy);
  const ankleRest: number = skin.restFrames?.[`${side}Foot`]?.flexion?.neutral ??
    0;
  return HUMAN_CALF_BELLIES.map((
    belly: IHumanMuscleBelly,
  ): IAutoMovieMeshMorphTarget => {
    const transfer = prepareHumanCalfTransfer(belly);
    let added: number = 0;
    for (let i: number = 0; i < points.length; ++i) {
      const point: IPoint = points[i]!;
      point.lift = transfer(point);
      added += point.flux * point.lift;
    }
    const moved: number[] = [];
    const invWhole: number = added / whole;
    for (let i: number = 0; i < points.length; ++i) {
      const { a, b, balance, lift } = points[i]!;
      const own: number = lift - balance * invWhole;
      if (Math.abs(own) < leastShift) continue;
      const v: number = pointVerts[i]!;
      moved.push(v);
      const o: number = 3 * v;
      shift[o] = own * (a * outx + b * frx);
      shift[o + 1] = own * (a * outy + b * fry);
      shift[o + 2] = own * (a * outz + b * frz);
    }
    const stored: ReturnType<typeof shape> = shape(shift, moved);
    for (let i: number = 0; i < moved.length; ++i) {
      const o: number = 3 * moved[i]!;
      shift[o] = 0;
      shift[o + 1] = 0;
      shift[o + 2] = 0;
    }
    const [far, near]: IHumanMuscleBelly["effort"] = belly.effort;
    return {
      name: `${side}LowerLeg_${belly.name}`,
      ...stored,
      weight: {
        factors: [
          {
            coordinate: { of: `${side}Foot`, axis: "flexion" },
            curve: anchorEffortAtRest(far, ankleRest),
          },
          { coordinate: { of: `${side}LowerLeg`, axis: "flexion" }, curve: near },
        ],
      },
    };
  });
}

/**
 * Anchor a decreasing ankle-effort curve so the bound rest posture carries
 * zero lift even when the neutral skin stands slightly plantarflexed.
 */
function anchorEffortAtRest(
  curve: IAutoMovieDrivenCurve,
  rest: number,
): IAutoMovieDrivenCurve {
  const first: IAutoMovieDrivenCurvePoint = curve.points[0]!;
  const last: IAutoMovieDrivenCurvePoint = curve.points[curve.points.length -
    1]!;
  if (rest >= last.source) return curve;
  return {
    points: [
      { source: Math.min(first.source, rest - 1), output: first.output },
      { source: rest, output: last.output },
    ],
  };
}

/** A skin vertex beside the shin: its place along it, outward and forward. */
interface ISample {
  v: number;
  at: number;
  x: number;
  z: number;
}

/** A skin vertex that the bellies move. */
interface IPoint {
  at: number;
  /** Direction away from the shin's axis, outward and forward. */
  a: number;
  b: number;
  /** Half extents of the limb at its place, outward and forward, in metres. */
  extent: readonly [out: number, front: number];
  /** Fades out towards both joints. */
  edge: number;
  /** Volume swept per metre of lift, six times. */
  flux: number;
  /** Lift for the current belly, before balancing its volume. */
  lift: number;
  /** Metres it gives back for the volume that the bellies add. */
  balance: number;
}
