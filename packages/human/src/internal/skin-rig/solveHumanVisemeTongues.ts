import { AutoMovieEngineSkinning } from "@automovie/engine";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  AutoMovieViseme,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanOralCavitySection,
  IAutoMovieHumanSkinWeightBinding,
  IAutoMovieHumanTonguePose,
  IAutoMovieHumanTongueRest,
} from "@automovie/interface";

import type { IHumanTongueSection } from "../head/mouth-construction/IHumanTongueSection";
import { humanTongueSections } from "../head/mouth-construction/humanTongueSections";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import { humanTonguePosePrepare } from "../head/tongue-pose/humanTonguePosePrepare";
import { humanSkeletonMathMultiply } from "../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import { HUMAN_VISEME_TONGUE_CONTACTS } from "./HUMAN_VISEME_TONGUE_CONTACTS";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import type { IHumanVisemeTongue } from "./IHumanVisemeTongue";
import type { IHumanVisemeTongueContact } from "./IHumanVisemeTongueContact";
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
}): IHumanVisemeTongue[] {
  const { rig, tongue, mouth } = input;
  const read: (pose: IAutoMovieHumanTonguePose) => IAutoMovieHelperPose[] =
    humanTonguePosePrepare({
      skeleton: { id: "tongue", bones: [], helpers: rig.helpers },
      tongueMotions: rig.motions,
    });
  const locals = AutoMovieEngineSkinning.prepareHelperLocals(rig.helpers);

  // Each joint's world frame under a jaw frame and the helpers' poses.
  function place(
    jaw: { position: readonly number[]; rotation: AutoMovieQuaternionTuple },
    helpers: readonly IAutoMovieHelperPose[],
  ): Map<AutoMovieSkinJoint, IFrame> {
    const local = locals({ helpers: [...helpers] });
    const frames: Map<AutoMovieSkinJoint, IFrame> = new Map([
      ["jaw", { position: [...jaw.position], rotation: jaw.rotation }],
    ]);
    rig.helpers.forEach((helper: IAutoMovieHelperBone, i: number): void => {
      const parent: IFrame = frames.get(helper.parent)!;
      const { translation: t, rotation: r } = local[i]!;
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
        rotation: humanSkeletonMathMultiply(parent.rotation, [r.x, r.y, r.z, r.w]),
      });
    });
    return frames;
  }
  const rest: Map<AutoMovieSkinJoint, IFrame> = place(input.jaw, []);

  // The tongue's points at rest, metres, and their weights.
  const sections: IHumanTongueSection[] = humanTongueSections(tongue);
  const length: number = tongue.tip - tongue.back;
  const molars: IHumanTongueSection = readHumanTongueSection(
    sections,
    (tongue.molars - tongue.back) / length,
  );
  const points: Record<IHumanVisemeTongueContact["point"], AutoMovieVector3Tuple> = {
    tip: [tongue.tip / 1000, sections.at(-1)!.centre / 1000, 0],
    dorsum: [tongue.molars / 1000, (molars.centre + molars.up) / 1000, 0],
  };
  const bindings: Record<
    IHumanVisemeTongueContact["point"],
    IAutoMovieHumanSkinWeightBinding
  > = {
    tip: truncateAndNormalizeWeights(rig.weigh(points.tip), "jaw", swapSkinJointSide),
    dorsum: truncateAndNormalizeWeights(
      rig.weigh(points.dorsum),
      "jaw",
      swapSkinJointSide,
    ),
  };

  // The palate's lining on the midline: the cavity's sections' tops.
  const roof: [number, number][] = mouth.cavity
    .map((s: IAutoMovieHumanOralCavitySection): [number, number] => [s.x, s.y + s.up])
    .sort((a, b): number => a[0] - b[0]);
  function roofAt(x: number): number {
    if (x <= roof[0]![0]) return roof[0]![1];
    if (x >= roof.at(-1)![0]) return roof.at(-1)![1];
    const k: number = roof.findIndex((p): boolean => p[0] > x) - 1;
    const [x0, y0] = roof[k]!;
    const [x1, y1] = roof[k + 1]!;
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  const between: number = (mouth.ridge[0] + mouth.palate[0]) / 2;
  const places: Record<IHumanVisemeTongueContact["place"], AutoMovieVector3Tuple> = {
    edge: [mouth.edge[0] / 1000, mouth.edge[1] / 1000, 0],
    ridge: [mouth.ridge[0] / 1000, mouth.ridge[1] / 1000, 0],
    postalveolar: [between / 1000, roofAt(between) / 1000, 0],
    palate: [tongue.molars / 1000, roofAt(tongue.molars) / 1000, 0],
  };

  const solved: IHumanVisemeTongue[] = [];
  for (const [viseme, contact] of Object.entries(HUMAN_VISEME_TONGUE_CONTACTS) as [
    AutoMovieViseme,
    IHumanVisemeTongueContact,
  ][]) {
    const motion: IHumanJawRig.IMotion | undefined = input.jaws.find(
      (m: IHumanJawRig.IMotion): boolean => m.channel === `viseme_${viseme}`,
    );
    const turn: AutoMovieQuaternionTuple = motion?.rotation ?? [0, 0, 0, 1];
    const jaw = {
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
    const pose = (values: readonly number[]): IAutoMovieHumanTonguePose =>
      Object.fromEntries(
        fields.map((field, k: number): [string, number] => [field, values[k]!]),
      );
    const reach = (values: readonly number[]): AutoMovieVector3Tuple => {
      const frames: Map<AutoMovieSkinJoint, IFrame> = place(jaw, read(pose(values)));
      const out: AutoMovieVector3Tuple = [0, 0, 0];
      binding.joints.forEach((joint: AutoMovieSkinJoint, k: number): void => {
        const w: number = binding.weights[k]!;
        if (w === 0) return;
        const from: IFrame = rest.get(joint)!;
        const to: IFrame = frames.get(joint)!;
        const inside: AutoMovieVector3Tuple = humanSkeletonMathRotate(
          [-from.rotation[0], -from.rotation[1], -from.rotation[2], from.rotation[3]],
          [
            moved[0] - from.position[0]!,
            moved[1] - from.position[1]!,
            moved[2] - from.position[2]!,
          ],
        );
        const turned: AutoMovieVector3Tuple = humanSkeletonMathRotate(
          to.rotation,
          inside,
        );
        for (let a: number = 0; a < 3; ++a)
          out[a] = out[a]! + w * (turned[a]! + to.position[a]!);
      });
      return out;
    };
    const target: AutoMovieVector3Tuple = places[contact.place];
    const values: number[] = levenbergMarquardt(
      fields.length,
      (x: readonly number[]): number[] => {
        const p: AutoMovieVector3Tuple = reach(x);
        return [
          p[0] - target[0],
          p[1] - target[1],
          ...x.map((v: number): number => EFFORT * v),
        ];
      },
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
 * Minimise `|f(x)|^2` over `x` in `[-1, 1]^n` from 0 by Levenberg-Marquardt
 * with Marquardt's diagonal scaling, the Jacobian by central differences
 * inside the box, each step projected onto the box.
 */
function levenbergMarquardt(
  n: number,
  f: (x: readonly number[]) => number[],
): number[] {
  const clamp = (v: number): number => Math.max(-1, Math.min(1, v));
  const cost = (r: readonly number[]): number =>
    r.reduce((s: number, v: number): number => s + v * v, 0);
  let x: number[] = new Array<number>(n).fill(0);
  let r: number[] = f(x);
  let c: number = cost(r);
  let lambda: number = 1e-3;
  for (let iteration: number = 0; iteration < 200; ++iteration) {
    const columns: number[][] = [];
    for (let k: number = 0; k < n; ++k) {
      const up: number[] = [...x];
      const down: number[] = [...x];
      up[k] = clamp(x[k]! + STEP);
      down[k] = clamp(x[k]! - STEP);
      const ru: number[] = f(up);
      const rd: number[] = f(down);
      const span: number = up[k]! - down[k]!;
      columns.push(ru.map((v: number, i: number): number => (v - rd[i]!) / span));
    }
    const a: number[][] = columns.map((ci: number[]): number[] =>
      columns.map((cj: number[]): number =>
        ci.reduce((s: number, v: number, i: number): number => s + v * cj[i]!, 0),
      ),
    );
    const g: number[] = columns.map((ci: number[]): number =>
      ci.reduce((s: number, v: number, i: number): number => s + v * r[i]!, 0),
    );
    const step: number[] = solve(
      a.map((row: number[], i: number): number[] =>
        row.map((v: number, j: number): number => (i === j ? v * (1 + lambda) : v)),
      ),
      g.map((v: number): number => -v),
    );
    const next: number[] = x.map((v: number, k: number): number => clamp(v + step[k]!));
    const rn: number[] = f(next);
    const cn: number = cost(rn);
    if (cn < c) {
      const moved: number = Math.hypot(
        ...next.map((v: number, k: number): number => v - x[k]!),
      );
      x = next;
      r = rn;
      c = cn;
      lambda = Math.max(1e-9, lambda / 3);
      if (moved < 1e-9) break;
    } else {
      lambda *= 4;
      if (lambda > 1e9) break;
    }
  }
  return x;
}

/** The central difference's half step, field units. */
const STEP: number = 1e-4;

/** Solve `a x = b` by Gaussian elimination with partial pivoting. */
function solve(a: number[][], b: number[]): number[] {
  const n: number = b.length;
  const m: number[][] = a.map((row: number[], i: number): number[] => [...row, b[i]!]);
  for (let col: number = 0; col < n; ++col) {
    let pivot: number = col;
    for (let row: number = col + 1; row < n; ++row)
      if (Math.abs(m[row]![col]!) > Math.abs(m[pivot]![col]!)) pivot = row;
    [m[col], m[pivot]] = [m[pivot]!, m[col]!];
    const d: number = m[col]![col]!;
    if (d === 0) continue;
    for (let row: number = col + 1; row < n; ++row) {
      const k: number = m[row]![col]! / d;
      for (let j: number = col; j <= n; ++j) m[row]![j] = m[row]![j]! - k * m[col]![j]!;
    }
  }
  const x: number[] = new Array<number>(n).fill(0);
  for (let row: number = n - 1; row >= 0; --row) {
    const d: number = m[row]![row]!;
    if (d === 0) continue;
    let s: number = m[row]![n]!;
    for (let j: number = row + 1; j < n; ++j) s -= m[row]![j]! * x[j]!;
    x[row] = s / d;
  }
  return x;
}
