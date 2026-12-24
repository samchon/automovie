import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../humanoid-rom/DEFAULT_JOINT_AXES";
import type { IHumanAngleRange } from "../humanoid-rom/IHumanAngleRange";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import type { IHumanBone } from "../skin-rig/IHumanBone";

/**
 * Place the folds of a skin, one at each side to which a joint bends far enough to press
 * the skin together.
 *
 * A joint swings its bone about its two axes across the bone, each way as far as its range
 * goes from the rest pose. Where that is beyond the onset, a fold lies to that side as far
 * from the joint as the joint lies deep there, and reaches as far around that place. The
 * passes grow with the square of the number of edges in that reach, because a pass spreads
 * by the square of an edge.
 *
 * The backs of the knees, the armpits, the groins and the knuckles of a person follow from
 * this one law, and so do the hocks of a horse. No joint is known by its name.
 *
 * @param skin The skin, facing outward, metres.
 * @param rest The resolved bones of the rest pose.
 * @param bones The bones with their parents and ranges.
 * @param given Bones whose skin moves by a law of its own. They make no fold.
 * @returns The folds and the vertices inside them. A joint that meets no skin to a side
 *   has no fold there.
 * @reference Humanoit ab8ca9cfab (MIT), `src/body/creases.js`, `makeFairing`: the plateau,
 *   the range of bend over which a fold sets in, and the passes on a mesh of its size, which `SPREAD`
 *   states free of that size. The source lists the folds of one body by hand.
 */
export function deriveSkinFolds(
  skin: { readonly positions: ArrayLike<number>; readonly indices: ArrayLike<number> },
  rest: readonly IAutoMovieResolvedBone[],
  bones: readonly Pick<IHumanBone, "bone" | "parent" | "constraint">[],
  joints: {
    readonly axes: Readonly<Partial<Record<string, IHumanJointAxes>>>;
    readonly rests: Readonly<Partial<Record<string, IHumanRestAngles>>>;
  },
  given: { has(bone: string): boolean },
): IAutoMovieMeshSkinCorrectives {
  const { positions, indices } = skin;
  const resolved: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    rest.map((one): [string, IAutoMovieResolvedBone] => [one.bone, one]),
  );
  const folds: IAutoMovieMeshSkinCorrectives.IFold[] = [];
  const moved: Uint8Array = new Uint8Array(positions.length / 3);
  for (const { bone, parent, constraint } of bones) {
    if (parent === null || constraint === null || given.has(bone)) continue;
    const { worldPosition: joint, worldRotation }: IAutoMovieResolvedBone =
      resolved.get(bone)!;
    const above: IAutoMovieResolvedBone = resolved.get(parent)!;
    const axes: IHumanJointAxes = joints.axes[bone] ?? DEFAULT_JOINT_AXES;
    // The line of the bone is its twist axis, on the side away from its parent.
    const line: IAutoMovieVector3 = Q.rotateVector(
      worldRotation,
      V.normalize(axes.twist),
    );
    const away: IAutoMovieVector3 = V.subtract(joint, above.worldPosition);
    const along: IAutoMovieVector3 = V.scale(line, V.dot(line, onward(bone) ?? away) < 0 ? -1 : 1);
    for (const name of ["flexion", "abduction"] as const) {
      const range: IHumanAngleRange | null = constraint[name];
      if (range === null) continue;
      const { sign = 1, neutral = 0 } = joints.rests[bone]?.[name] ?? {};
      const about: IAutoMovieVector3 = Q.rotateVector(
        worldRotation,
        V.normalize(axes[name]),
      );
      for (const end of [range.min, range.max]) {
        const turn: number = (sign * (end - neutral) * Math.PI) / 180;
        if (Math.abs(turn) <= ONSET) continue;
        const toward: IAutoMovieVector3 = V.scale(
          V.cross(about, along),
          Math.sign(turn),
        );
        if (V.length(toward) <= 0) continue;
        press(bone, parent, joint, along, V.normalize(toward));
      }
    }
  }
  return {
    moved: Uint32Array.from(
      Array.from(moved.keys()).filter((v) => moved[v] === 1),
    ),
    folds,
  };

  /** The way from a joint to the middle of the joints that ride it. */
  function onward(bone: string): IAutoMovieVector3 | null {
    const riders: IAutoMovieVector3[] = bones
      .filter((one) => one.parent === bone && !given.has(one.bone))
      .map((one) => resolved.get(one.bone)!.worldPosition);
    return riders.length === 0
      ? null
      : V.subtract(V.mean(riders), resolved.get(bone)!.worldPosition);
  }

  /** Lay the fold where a bend to one side presses the skin. */
  function press(
    bone: string,
    parent: string,
    joint: IAutoMovieVector3,
    along: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): void {
    const depth: number = depthOf(joint, toward);
    if (depth <= 0 || depth === Infinity) return;
    const center: IAutoMovieVector3 = V.addScaled(joint, toward, depth);
    const inside: number[] = [];
    for (let v: number = 0; v < moved.length; ++v)
      if (
        Math.abs(positions[3 * v]! - center.x) < depth &&
        Math.abs(positions[3 * v + 1]! - center.y) < depth &&
        Math.abs(positions[3 * v + 2]! - center.z) < depth
      )
        inside.push(v);
    if (inside.length === 0) return;
    for (const v of inside) moved[v] = 1;
    const bent: IAutoMovieResolvedBone = resolved.get(bone)!;
    folds.push({
      center,
      radius: { x: depth, y: depth, z: depth },
      plateau: PLATEAU,
      share: SHARE,
      passes: Math.max(1, Math.round(SPREAD * (depth / edgeAt(new Set(inside))) ** 2)),
      swings: [{
        bone,
        parent,
        axis: Q.rotateVector(Q.inverse(bent.worldRotation), along),
        toward: Q.rotateVector(
          Q.inverse(resolved.get(parent)!.worldRotation),
          toward,
        ),
      }],
      from: ONSET,
      to: WHOLE,
    });
  }

  /**
   * How deep a joint lies under the skin to one side: the breadth of the largest ball that
   * starts at the joint, lies to that side and holds no skin. In a round limb that is the
   * straight way to the skin. Where a limb leaves a trunk or a neck, the straight way runs on
   * through these, and the ball ends at the skin beside the joint.
   */
  function depthOf(joint: IAutoMovieVector3, toward: IAutoMovieVector3): number {
    let least: number = Infinity;
    for (let v: number = 0; v < moved.length; ++v) {
      const way: IAutoMovieVector3 = {
        x: positions[3 * v]! - joint.x,
        y: positions[3 * v + 1]! - joint.y,
        z: positions[3 * v + 2]! - joint.z,
      };
      const ahead: number = V.dot(way, toward);
      if (ahead > 0) least = Math.min(least, V.dot(way, way) / ahead);
    }
    return least;
  }

  /** The mean length of the edges that touch some vertices, metres. */
  function edgeAt(inside: ReadonlySet<number>): number {
    let sum: number = 0;
    let count: number = 0;
    for (let i: number = 0; i < indices.length; ++i) {
      const a: number = indices[i]!;
      if (!inside.has(a)) continue;
      const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
      sum += Math.hypot(
        ...[0, 1, 2].map((k) => positions[3 * a + k]! - positions[3 * b + k]!),
      );
      ++count;
    }
    return count === 0 || sum === 0 ? Infinity : sum / count;
  }
}

/** Turn from rest at which the skin starts to press together, radians. */
const ONSET: number = 0.3;

/** Turn from rest at which it is pressed whole, radians. */
const WHOLE: number = 0.91;

/** Part of a fold's reach that takes its whole share. */
const PLATEAU: number = 0.38;

/** Share of the way to the neighbours' mean at the middle of a fold. */
const SHARE: number = 0.5;

/**
 * Passes over the square of the edges in a fold's reach. The source's 18 passes, on edges
 * of about one centimetre over its folds of about eight and a half.
 */
const SPREAD: number = 0.25;
