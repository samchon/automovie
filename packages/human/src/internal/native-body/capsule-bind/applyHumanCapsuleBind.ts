import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanSkinStepPrepareRamp } from "../../anatomical-support/skin-step/humanSkinStepPrepareRamp";
import { humanSegmentFrameMatrix } from "../../kinematics/segment-frame/humanSegmentFrameMatrix";
import { humanSegmentFrameMultiply } from "../../kinematics/segment-frame/humanSegmentFrameMultiply";
import { humanSegmentFrameMultiplyVector } from "../../kinematics/segment-frame/humanSegmentFrameMultiplyVector";
import { humanSegmentFrameTranspose } from "../../kinematics/segment-frame/humanSegmentFrameTranspose";
import type { IHumanCapsuleBindInput } from "./IHumanCapsuleBindInput";
import type { IHumanCapsuleBindResult } from "./IHumanCapsuleBindResult";
import { evaluateHumanCapsuleBindWeight } from "./evaluateHumanCapsuleBindWeight";

/**
 * Apply bilateral capsule-contest linear-blend skinning to move a realized
 * skin mesh from its build pose to target rotations at the specified bound
 * joints.
 *
 * Mathematical and anatomical basis:
 * - For each joint `j` with parent `p`, the incremental world rigid turn from
 *   the build frame `A_j` to target local rotation `R_target` is
 *   `T_j = A_p R_target A_j^T in SO(3)` (`Derived`).
 * - Each vertex `v` in the joint's eligible owner set moves by the convex
 *   combination `(1 - w) p_v + w (o_j + T_j (p_v - o_j))`, where
 *   `w in [0, 1]` is the normalized capsule-contest + longitudinal quintic
 *   smoothstep weight (`evaluateHumanCapsuleBindWeight`, `Derived`).
 * - Bilateral symmetry (`Derived`): the mirrored side (`-Z`) applies the
 *   conjugate turn `D T_j D` with `D = diag(1, 1, -1)` around mirrored chains
 *   and rivals using identical skin depths measured on the stored side (`z >= 0`),
 *   guaranteeing exact `z -> -z` symmetry.
 * - Provisional maturity: step parameters calibrated by least-squares fit to
 *   MPFB2's default HM08 weights (`Source` / `ESTIMATE`) are single-rig
 *   approximations until multi-subject biomechanical skinning data replace them.
 */
export function applyHumanCapsuleBind(
  input: IHumanCapsuleBindInput,
): IHumanCapsuleBindResult {
  const { frames, chain, pointAt, target, mesh, joints }: IHumanCapsuleBindInput =
    input;
  const positions: Float64Array = Float64Array.from(mesh.positions);
  const count: number = positions.length / 3;
  const ramp: (x: number) => number = humanSkinStepPrepareRamp();
  function ownerOf(v: number): string {
    return mesh.owners[mesh.coordinates[3 * v]!]!;
  }
  function datumMetres(name: string): AutoMovieVector3Tuple {
    const twin: boolean = name.endsWith("'");
    const p: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
      pointAt(twin ? name.slice(0, -1) : name),
      1 / 1000,
    );
    return twin ? [p[0], p[1], -p[2]] : p;
  }
  function vertexPoint(v: number): AutoMovieVector3Tuple {
    return [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
  }
  const receipts: IHumanCapsuleBindResult["moved"] = [];
  for (const joint of joints) {
    const movingChain: AutoMovieVector3Tuple[] = joint.chain.map(datumMetres);
    const rivals: AutoMovieVector3Tuple[][] = joint.rivals.map(
      (r: readonly string[]): AutoMovieVector3Tuple[] => r.map(datumMetres),
    );
    const frame: IAutoMovieHumanSegmentFrame | undefined = frames.get(
      joint.name,
    );
    if (frame === undefined)
      throw new Error("capsule bind: missing frame for " + joint.name);
    const parent: string | null | undefined = chain.find(
      (segment: IAutoMovieHumanSegmentJoint): boolean =>
        segment.name === joint.name,
    )?.parent;
    if (parent === undefined || parent === null)
      throw new Error("capsule bind: " + joint.name + " has no parent segment");
    const parentFrame: IAutoMovieHumanSegmentFrame | undefined =
      frames.get(parent);
    if (parentFrame === undefined)
      throw new Error("capsule bind: missing parent frame " + parent);
    // Incremental world rigid turn from build frame to target rotation: A_parent R_target A_joint^T.
    const turn: AutoMovieMatrix3Tuple = humanSegmentFrameMultiply(
      humanSegmentFrameMatrix(parentFrame),
      humanSegmentFrameMultiply(
        target(joint.name),
        humanSegmentFrameTranspose(humanSegmentFrameMatrix(frame)),
      ),
    );
    const theta: number = Math.acos(
      Math.max(
        -1,
        Math.min(1, (turn[0][0] + turn[1][1] + turn[2][2] - 1) / 2),
      ),
    );
    const own: boolean[] = Array.from(
      { length: count },
      (_: unknown, v: number): boolean => joint.owners.test(ownerOf(v)),
    );
    // Local skin depth of each bone capsule at its first segment's midpoint, read on z >= 0.
    function skinDepth(points: readonly AutoMovieVector3Tuple[]): number {
      const centre: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.add(points[0]!, points[1]!),
        0.5,
      );
      let least: number = Infinity;
      for (let v: number = 0; v < count; ++v)
        if (own[v] && positions[3 * v + 2]! >= 0)
          least = Math.min(
            least,
            Math.hypot(
              ...AutoMovieEngineSolidVector.sub(vertexPoint(v), centre),
            ),
          );
      return least;
    }
    const radius: number = skinDepth(movingChain);
    const rivalRadii: number[] = rivals.map(skinDepth);
    let moved: number = 0;
    let full: number = 0;
    for (const mirrored of [false, true]) {
      function mirrorPoint(q: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
        return mirrored ? [q[0], q[1], -q[2]] : q;
      }
      const sideChain: AutoMovieVector3Tuple[] = movingChain.map(mirrorPoint);
      const sideRivals: AutoMovieVector3Tuple[][] = rivals.map(
        (r: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] =>
          r.map(mirrorPoint),
      );
      const sidePivot: AutoMovieVector3Tuple = sideChain[0]!;
      const sideTurn: AutoMovieMatrix3Tuple = mirrored
        ? humanSegmentFrameMultiply(
            MIRROR,
            humanSegmentFrameMultiply(turn, MIRROR),
          )
        : turn;
      for (let v: number = 0; v < count; ++v) {
        if (!own[v]) continue;
        const p: AutoMovieVector3Tuple = vertexPoint(v);
        const share: number = evaluateHumanCapsuleBindWeight(
          p,
          sideChain,
          sideRivals,
          radius,
          rivalRadii,
          joint.contest,
          joint.along,
          ramp,
        );
        if (share <= 0) continue;
        const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
          p,
          AutoMovieEngineSolidVector.scale(
            AutoMovieEngineSolidVector.sub(
              AutoMovieEngineSolidVector.add(
                sidePivot,
                humanSegmentFrameMultiplyVector(
                  sideTurn,
                  AutoMovieEngineSolidVector.sub(p, sidePivot),
                ),
              ),
              p,
            ),
            share,
          ),
        );
        positions[3 * v] = q[0];
        positions[3 * v + 1] = q[1];
        positions[3 * v + 2] = q[2];
        ++moved;
        if (share >= 0.999) ++full;
      }
    }
    receipts.push({
      name: joint.name,
      moved,
      full,
      degrees: (theta * 180) / Math.PI,
    });
  }
  return { positions, moved: receipts };
}

/** Reflection across the bilateral median plane `z = 0`. */
const MIRROR: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];
