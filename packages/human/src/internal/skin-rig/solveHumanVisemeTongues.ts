import { AutoMovieCoreMath, AutoMovieCoreSkinning } from "@automovie/core";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  AutoMovieViseme,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieHumanTonguePose,
  IAutoMovieHumanTongueRest,
} from "@automovie/interface";

import { humanTonguePosePrepare } from "../head/tongue-pose/humanTonguePosePrepare";
import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import { HUMAN_VISEME_TONGUE_CONTACTS } from "./HUMAN_VISEME_TONGUE_CONTACTS";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import type { IHumanVisemeTongue } from "./IHumanVisemeTongue";
import type { IHumanVisemeTongueContact } from "./IHumanVisemeTongueContact";
import { humanVisemeTongueLandmarks } from "./humanVisemeTongueLandmarks";
import { swapSkinJointSide } from "./swapSkinJointSide";
import { truncateAndNormalizeWeights } from "./truncateAndNormalizeWeights";

/**
 * Solve the tongue's pose under each viseme that closes the tongue on the
 * mouth's roof (`HUMAN_VISEME_TONGUE_CONTACTS`), with the viseme's jaw.
 *
 * The contact's place stands on the midline in the head, which the jaw does
 * not move: the upper incisors' edge, the alveolar ridge, or the palate's
 * lining, the cavity's sections' tops read linearly by forward place, midway
 * between the ridge and the vault or over the molars. The tongue's point is
 * its tip or its dorsum's top at the molars' section, skinned as the tongue
 * is: its weights (`IHumanTongueRig.weigh`), the viseme's slide of the lower
 * mouth parts added before the skinning, the jaw turned by the viseme and
 * the helpers moved by the pose (`humanTonguePosePrepare`).
 *
 * The pose is the least effort that brings the point onto the place:
 * Levenberg-Marquardt on the point's miss in the midsagittal plane plus a
 * small multiple of the fields, each field held in `[-1, 1]` (Own). The tip
 * moves by `protrusion`, `height`, `tipElevation` and `curl`, the dorsum by
 * `height` and `protrusion`; the sided fields stay 0, so the pose is
 * symmetric.
 *
 * Reference: D. W. Marquardt, "An algorithm for least-squares estimation of
 * nonlinear parameters", J. SIAM 11(2), 1963, doi:10.1137/0111030.
 *
 * @param input The tongue's rig and rest, the mouth, the jaw bone's rest
 *   world frame (metres) and each viseme's jaw motion
 *   (`deriveHumanVisemeJaws`).
 * @returns Each contact viseme's pose and where its point reaches, in Meta's
 *   order.
 */
export function solveHumanVisemeTongues(input: {
  rig: IHumanTongueRig;
  tongue: IAutoMovieHumanTongueRest;
  mouth: Pick<IAutoMovieHumanOralAnatomy, "edge" | "ridge" | "palate" | "cavity">;
  jaw: { position: readonly number[]; rotation: AutoMovieQuaternionTuple };
  jaws: readonly IHumanJawRig.IMotion[];
  counts?: { signBoxes: number; lmIterations: number; reachCalls: number };
}): IHumanVisemeTongue[] {
  const { rig, tongue, mouth, counts }: typeof input = input;
  const read: (pose: IAutoMovieHumanTonguePose) => IAutoMovieHelperPose[] =
    humanTonguePosePrepare({
      skeleton: { id: "tongue", bones: [], helpers: rig.helpers },
      tongueMotions: rig.motions,
    });
  const locals: ReturnType<typeof AutoMovieCoreSkinning.prepareHelperLocals> =
    AutoMovieCoreSkinning.prepareHelperLocals(rig.helpers);

  // Each joint's world frame under a jaw frame and the helpers' poses.
  function place(
    jaw: { position: readonly number[]; rotation: AutoMovieQuaternionTuple },
    helpers: readonly IAutoMovieHelperPose[],
  ): Map<AutoMovieSkinJoint, IFrame> {
    const local: ReturnType<typeof locals> = locals({ helpers: [...helpers] });
    const frames: Map<AutoMovieSkinJoint, IFrame> = new Map([
      ["jaw", { position: [...jaw.position], rotation: jaw.rotation }],
    ]);
    rig.helpers.forEach((helper: IAutoMovieHelperBone, i: number): void => {
      const parent: IFrame = frames.get(helper.parent)!;
      const { translation: t, rotation: r }: typeof local[number] = local[i]!;
      const offset: AutoMovieVector3Tuple = humanSkeletonMathRotate(
        parent.rotation,
        [t.x, t.y, t.z],
      );
      frames.set(helper.bone, {
        position: [
          parent.position[0]! + offset[0],
          parent.position[1]! + offset[1],
          parent.position[2]! + offset[2],
        ],
        rotation: humanSkeletonMathMultiply(parent.rotation, [
          r.x,
          r.y,
          r.z,
          r.w,
        ]),
      });
    });
    return frames;
  }
  const rest: Map<AutoMovieSkinJoint, IFrame> = place(input.jaw, []);

  // The tongue's points at rest, metres, and their weights.
  const { points, places }: ReturnType<typeof humanVisemeTongueLandmarks> =
    humanVisemeTongueLandmarks(tongue, mouth);
  const bindings: Record<
    IHumanVisemeTongueContact["point"],
    IAutoMovieHumanSkinWeightBinding
  > = {
    tip: truncateAndNormalizeWeights(
      rig.weigh(points.tip),
      "jaw",
      swapSkinJointSide,
    ),
    dorsum: truncateAndNormalizeWeights(
      rig.weigh(points.dorsum),
      "jaw",
      swapSkinJointSide,
    ),
  };

  const solved: IHumanVisemeTongue[] = [];
  for (const [viseme, contact] of Object.entries(
    HUMAN_VISEME_TONGUE_CONTACTS,
  ) as [
    AutoMovieViseme,
    IHumanVisemeTongueContact,
  ][]) {
    const motion: IHumanJawRig.IMotion | undefined = input.jaws.find(
      (m: IHumanJawRig.IMotion): boolean => m.channel === `viseme_${viseme}`,
    );
    const turn: AutoMovieQuaternionTuple = motion?.rotation ?? [0, 0, 0, 1];
    const jaw: IFrame = {
      position: input.jaw.position,
      rotation: humanSkeletonMathMultiply(turn, input.jaw.rotation),
    };
    // The lower mouth parts' slide, R^-1 r, added before the skinning.
    const slide: AutoMovieVector3Tuple = humanSkeletonMathRotate(
      [-turn[0], -turn[1], -turn[2], turn[3]],
      motion?.residual ?? [0, 0, 0],
    );
    const point: AutoMovieVector3Tuple = points[contact.point];
    const moved: AutoMovieVector3Tuple = [
      point[0] + slide[0],
      point[1] + slide[1],
      point[2] + slide[2],
    ];
    const binding: IAutoMovieHumanSkinWeightBinding = bindings[contact.point];
    const fields: readonly (keyof IAutoMovieHumanTonguePose)[] =
      contact.point === "tip"
        ? ["protrusion", "height", "tipElevation", "curl"]
        : ["height", "protrusion"];
    function pose(values: readonly number[]): IAutoMovieHumanTonguePose {
      return Object.fromEntries(
        fields.map((field: keyof IAutoMovieHumanTonguePose, k: number): [string, number] =>
          [field, values[k]!],
        ),
      );
    }
    // Only the posed frames vary during the solve.
    const offsets: AutoMovieVector3Tuple[] = binding.joints.map(
      (joint: AutoMovieSkinJoint, k: number): AutoMovieVector3Tuple => {
        if (binding.weights[k] === 0) return [0, 0, 0];
        const from: IFrame = rest.get(joint)!;
        return humanSkeletonMathRotate(
          [
            -from.rotation[0],
            -from.rotation[1],
            -from.rotation[2],
            from.rotation[3],
          ],
          [
            moved[0] - from.position[0]!,
            moved[1] - from.position[1]!,
            moved[2] - from.position[2]!,
          ],
        );
      },
    );
    function reach(values: readonly number[]): AutoMovieVector3Tuple {
      if (counts !== undefined) counts.reachCalls += 1;
      const frames: Map<AutoMovieSkinJoint, IFrame> = place(
        jaw,
        read(pose(values)),
      );
      const out: AutoMovieVector3Tuple = [0, 0, 0];
      binding.joints.forEach((joint: AutoMovieSkinJoint, k: number): void => {
        const w: number = binding.weights[k]!;
        if (w === 0) return;
        const to: IFrame = frames.get(joint)!;
        const turned: AutoMovieVector3Tuple = humanSkeletonMathRotate(to.rotation, offsets[k]!);
        for (let a: number = 0; a < 3; ++a)
          out[a] = out[a]! + w * (turned[a]! + to.position[a]!);
      });
      return out;
    }
    const target: AutoMovieVector3Tuple = places[contact.place];
    const values: number[] = solveSignedControls(
      fields.length,
      (x: readonly number[]): number[] => {
        const p: AutoMovieVector3Tuple = reach(x);
        return [
          p[0] - target[0],
          p[1] - target[1],
          ...x.map((v: number): number => EFFORT * v),
        ];
      },
      counts,
    );
    solved.push({
      viseme,
      pose: pose(values),
      contact,
      target,
      reached: reach(values),
    });
  }
  return solved;
}

interface IFrame {
  position: readonly number[];
  rotation: AutoMovieQuaternionTuple;
}

/**
 * The miss, metres, one field's full motion costs as much as: small, so the
 * contact closes to a small fraction of a millimetre and the fields only
 * break the tie among the poses that close it (Own).
 */
const EFFORT: number = 1e-4;

/**
 * Each sign drives a different set of joints. A central difference across
 * zero averages two unrelated derivatives. Enumerate the two or four
 * controls' sign combinations and solve on each smooth box. Keep the
 * smallest complete objective, including effort.
 */
function solveSignedControls(
  n: number,
  f: (x: readonly number[]) => number[],
  counts?: { signBoxes: number; lmIterations: number; reachCalls: number },
): number[] {
  const origin: number[] = new Array<number>(n).fill(0);
  const residual: number[] = f(origin);
  const initial: number = squaredCost(residual);
  let best: number = initial;
  let result: number[] = origin;
  if (best === 0) return result;
  const derivatives: number[][] = [];
  for (let k: number = 0; k < n; ++k)
    for (const step of [STEP, -STEP]) {
      const sample: number[] = [...origin];
      sample[k] = step;
      derivatives.push(
        f(sample).map(
          (v: number, i: number): number => (v - residual[i]!) / STEP,
        ),
      );
    }
  for (let mask: number = 0; mask < AutoMovieCoreMath.pow(2, n); ++mask) {
    if (counts !== undefined) counts.signBoxes += 1;
    const sign: number[] = Array.from(
      { length: n },
      (_: unknown, k: number): number => mask & (1 << k) ? -1 : 1,
    );
    function signed(x: readonly number[]): number[] {
      return x.map((value: number, k: number): number => sign[k]! * value);
    }
    const [values, cost]: [number[], number] = levenbergMarquardt(
      origin,
      residual,
      initial,
      sign.map(
        (s: number, k: number): number[] => derivatives[2 * k + Number(s < 0)]!,
      ),
      (x: readonly number[]): number[] => f(signed(x)),
      counts,
    );
    if (cost < best) {
      best = cost;
      result = signed(values);
    }
  }
  return result;
}

/** The residual includes both landmark error and control effort. */
function squaredCost(r: readonly number[]): number {
  return r.reduce((sum: number, v: number): number => sum + v * v, 0);
}

/**
 * Minimise the squared residual over one unit box. Use Marquardt's diagonal
 * scaling, one-sided differences at the bounds and the active set from
 * SciPy 1.15.3, scipy.optimize._lsq.dogbox (BSD-3-Clause).
 */
function levenbergMarquardt(
  origin: number[],
  residual: number[],
  initial: number,
  first: number[][],
  f: (x: readonly number[]) => number[],
  counts?: { signBoxes: number; lmIterations: number; reachCalls: number },
): [number[], number] {
  function clamp(v: number): number {
    return Math.max(0, Math.min(1, v));
  }
  const n: number = origin.length;
  const m: number = residual.length;
  let x: number[] = origin;
  let r: number[] = residual;
  let c: number = initial;
  let lambda: number = 1e-3;
  let iterations: number = 0;

  // Hoist flat scratch buffers across LM iterations to avoid per-step array
  // and matrix boxing while preserving exact floating-point evaluation order.
  const probeUp: number[] = new Array<number>(n);
  const probeDown: number[] = new Array<number>(n);
  const cols: Float64Array = new Float64Array(n * m);
  const normalA: Float64Array = new Float64Array(n * n);
  const grad: Float64Array = new Float64Array(n);
  const aug: Float64Array = new Float64Array(n * (n + 1));
  const step: Float64Array = new Float64Array(n);
  const nextBuf: number[] = new Array<number>(n);

  for (let iteration: number = 0; iteration < 200; ++iteration) {
    ++iterations;
    const reuseCount: number = x === origin ? first.length : 0;
    for (let k: number = 0; k < reuseCount; ++k) {
      const src: number[] = first[k]!;
      const cOff: number = k * m;
      for (let i: number = 0; i < m; ++i) cols[cOff + i] = src[i]!;
    }
    for (let k: number = reuseCount; k < n; ++k) {
      for (let j: number = 0; j < n; ++j) {
        const xv: number = x[j]!;
        probeUp[j] = xv;
        probeDown[j] = xv;
      }
      const xk: number = x[k]!;
      const upK: number = clamp(xk + STEP);
      const downK: number = clamp(xk - STEP);
      probeUp[k] = upK;
      probeDown[k] = downK;
      const ru: number[] = upK === xk ? r : f(probeUp);
      const rd: number[] = downK === xk ? r : f(probeDown);
      const span: number = upK - downK;
      const cOff: number = k * m;
      for (let i: number = 0; i < m; ++i)
        cols[cOff + i] = (ru[i]! - rd[i]!) / span;
    }
    for (let i: number = 0; i < n; ++i) {
      const ciOff: number = i * m;
      for (let j: number = 0; j < n; ++j) {
        const cjOff: number = j * m;
        let s: number = 0;
        for (let l: number = 0; l < m; ++l) s += cols[ciOff + l]! * cols[cjOff + l]!;
        normalA[i * n + j] = s;
      }
      let sg: number = 0;
      for (let l: number = 0; l < m; ++l) sg += cols[ciOff + l]! * r[l]!;
      grad[i] = sg;
    }
    for (let k: number = 0; k < n; ++k) {
      if (!((x[k] === 0 && grad[k]! > 0) || (x[k] === 1 && grad[k]! < 0)))
        continue;
      for (let j: number = 0; j < n; ++j) {
        normalA[k * n + j] = 0;
        normalA[j * n + k] = 0;
      }
      normalA[k * n + k] = 1;
      grad[k] = 0;
    }
    // Rejection changes the damping only. Keep the Jacobian and its
    // normal equations until there is a new point to differentiate.
    for (;;) {
      solveLinearFlat(normalA, grad, lambda, n, aug, step);
      let same: boolean = true;
      for (let k: number = 0; k < n; ++k) {
        const v: number = clamp(x[k]! + step[k]!);
        nextBuf[k] = v;
        if (v !== x[k]) same = false;
      }
      if (same) {
        if (counts !== undefined) counts.lmIterations += iterations;
        return [x, c];
      }
      const rn: number[] = f(nextBuf);
      const cn: number = squaredCost(rn);
      if (cn < c) {
        let movedSq: number = 0;
        const accepted: number[] = new Array<number>(n);
        for (let k: number = 0; k < n; ++k) {
          const v: number = nextBuf[k]!;
          const d: number = v - x[k]!;
          movedSq += d * d;
          accepted[k] = v;
        }
        const moved: number = Math.sqrt(movedSq);
        x = accepted;
        r = rn;
        c = cn;
        lambda = Math.max(1e-9, lambda / 3);
        if (moved < 1e-9) {
          if (counts !== undefined) counts.lmIterations += iterations;
          return [x, c];
        }
        break;
      } else {
        ++iteration;
        lambda *= 4;
        if (iteration === 200 || lambda > 1e9) {
          if (counts !== undefined) counts.lmIterations += iterations;
          return [x, c];
        }
      }
    }
  }
  if (counts !== undefined) counts.lmIterations += iterations;
  return [x, c];
}

/** The central difference's half step, field units. */
const STEP: number = 1e-4;

/** Solve `(A + lambda * diag(A)) x = -g` by Gaussian elimination with partial pivoting into `out`. */
function solveLinearFlat(
  a: Float64Array,
  g: Float64Array,
  lambda: number,
  n: number,
  m: Float64Array,
  out: Float64Array,
): void {
  const cols: number = n + 1;
  const diagScale: number = 1 + lambda;
  for (let row: number = 0; row < n; ++row) {
    const aOff: number = row * n;
    const mOff: number = row * cols;
    for (let col: number = 0; col < n; ++col) {
      const v: number = a[aOff + col]!;
      m[mOff + col] = row === col ? v * diagScale : v;
    }
    m[mOff + n] = -g[row]!;
  }
  for (let col: number = 0; col < n; ++col) {
    let pivot: number = col;
    let best: number = Math.abs(m[col * cols + col]!);
    for (let row: number = col + 1; row < n; ++row) {
      const val: number = Math.abs(m[row * cols + col]!);
      if (val > best) {
        best = val;
        pivot = row;
      }
    }
    if (pivot !== col) {
      const cOff: number = col * cols;
      const pOff: number = pivot * cols;
      for (let j: number = col; j <= n; ++j) {
        const tmp: number = m[cOff + j]!;
        m[cOff + j] = m[pOff + j]!;
        m[pOff + j] = tmp;
      }
    }
    const cOff: number = col * cols;
    const d: number = m[cOff + col]!;
    if (d === 0) continue;
    for (let row: number = col + 1; row < n; ++row) {
      const rOff: number = row * cols;
      const k: number = m[rOff + col]! / d;
      for (let j: number = col; j <= n; ++j)
        m[rOff + j] = m[rOff + j]! - k * m[cOff + j]!;
    }
  }
  for (let row: number = n - 1; row >= 0; --row) {
    const rOff: number = row * cols;
    const d: number = m[rOff + row]!;
    if (d === 0) {
      out[row] = 0;
      continue;
    }
    let s: number = m[rOff + n]!;
    for (let j: number = row + 1; j < n; ++j) s -= m[rOff + j]! * out[j]!;
    out[row] = s / d;
  }
}
