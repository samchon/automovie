import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieMatrix3Tuple, AutoMovieVector3Tuple, IAutoMovieConstructionRealization, IAutoMovieHumanF1, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import type { AutoMovieHumanF1Bind } from "../../../generation/AutoMovieHumanF1Bind";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_BIND_NEUTRAL } from "./HUMAN_F1_BIND_NEUTRAL";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { humanSegmentFrameMatrix } from "../../kinematics/segment-frame/humanSegmentFrameMatrix";
import { humanSegmentFrameMultiply } from "../../kinematics/segment-frame/humanSegmentFrameMultiply";
import { humanSegmentFrameMultiplyVector } from "../../kinematics/segment-frame/humanSegmentFrameMultiplyVector";
import { humanSegmentFrameTranspose } from "../../kinematics/segment-frame/humanSegmentFrameTranspose";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanSkinStepPrepareRamp } from "../../anatomical-support/skin-step/humanSkinStepPrepareRamp";


type IStep = AutoMovieHumanF1Bind.IStep;

/**
 * Move a built skin to the target pose's rotations at the bound joints.
 *
 * @param built The assembly the skin was realized from.
 * @param target Each bound joint's rotation on its parent at the target pose.
 * @param mesh The realized skin, metres; the stored side has `z >= 0`.
 * @param joints The joints to bind, child before parent.
 * @returns The moved positions, metres, and per joint the count of vertices
 *   it moved and moved fully.
 * @evidence contracts/development/implementation.md#principled-implementation A capsule contest of the figure's own chains with quintic steps fitted to MPFB2's weights, each joint's rigid turn blended linearly.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One share rule; each joint states only its chains, owners and two steps.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No vertex is moved by hand; a joint moves only its owners' skin, and the twin takes the mirrored turn.
 * @evidence contracts/development/common.md#meaningful-documentation States the share's sources and its estimates.
 * @evidence contracts/development/implementation.md#efficient-algorithms Per joint one pass for the capsule depths and one for the shares.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Both sides read the stored side's capsules.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns call-owned arrays and leaves the mesh untouched.
 */
export function humanF1BindApply(
  built: IAutoMovieHumanF1.IAssembly,
  target: (name: string) => AutoMovieMatrix3Tuple,
  mesh: Pick<
    IAutoMovieConstructionRealization.IMesh,
    "positions" | "coordinates" | "owners"
  >,
  joints: readonly AutoMovieHumanF1Bind.IJoint[] = HUMAN_F1_BIND_NEUTRAL,
): {
  positions: Float64Array;
  moved: { name: string; moved: number; full: number; degrees: number }[];
} {
  const positions: Float64Array = Float64Array.from(mesh.positions);
  const count: number = positions.length / 3;
  const ramp: (x: number) => number = humanSkinStepPrepareRamp();
  const owner = (v: number): string => mesh.owners[mesh.coordinates[3 * v]!]!;
  const at = (name: string): AutoMovieVector3Tuple => {
    const twin: boolean = name.endsWith("'");
    const p: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
      humanF1PlacementPoint(
        twin ? name.slice(0, -1) : name,
        built.frames,
      ),
      1 / 1000,
    );
    return twin ? [p[0], p[1], -p[2]] : p;
  };
  const receipts: {
    name: string;
    moved: number;
    full: number;
    degrees: number;
  }[] = [];
  for (const joint of joints) {
    const contestShare: (x: number) => number = prepareStep(
      joint.contest,
      ramp,
    );
    const runShare: (x: number) => number = prepareStep(joint.along, ramp);
    const chain: AutoMovieVector3Tuple[] = joint.chain.map(at);
    const rivals: AutoMovieVector3Tuple[][] = joint.rivals.map(
      (r: string[]): AutoMovieVector3Tuple[] => r.map(at),
    );
    const frame = built.frames.get(joint.name)!;
    const parent: string | null | undefined =
      HUMAN_F1_PLACING_CHAIN.find(
        (segment: IAutoMovieHumanSegmentJoint): boolean =>
          segment.name === joint.name,
      )?.parent;
    if (parent === undefined || parent === null)
      throw new Error("f1 bind: " + joint.name + " has no parent segment");
    // The turn the target rotation adds, in the figure's frame: A_parent R A_joint^T.
    const turn: AutoMovieMatrix3Tuple = humanSegmentFrameMultiply(
      humanSegmentFrameMatrix(built.frames.get(parent)!),
      humanSegmentFrameMultiply(
        target(joint.name),
        humanSegmentFrameTranspose(
          humanSegmentFrameMatrix(frame),
        ),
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
      (_: unknown, v: number): boolean => joint.owners.test(owner(v)),
    );
    const point = (v: number): AutoMovieVector3Tuple => [
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    ];
    // Each capsule's radius: the skin's depth at its first segment's middle, read on the stored side's owned skin.
    const depth = (points: AutoMovieVector3Tuple[]): number => {
      const centre: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.add(points[0]!, points[1]!),
        0.5,
      );
      let least: number = Infinity;
      for (let v: number = 0; v < count; ++v)
        if (own[v] && positions[3 * v + 2]! >= 0)
          least = Math.min(least, Math.hypot(...AutoMovieEngineSolidVector.sub(point(v), centre)));
      return least;
    };
    const radius: number = depth(chain);
    const rivalRadii: number[] = rivals.map(depth);
    let moved: number = 0;
    let full: number = 0;
    // Each side is a joint of its own: the twin's chains, rivals and turn are the stored side's mirrored in the median plane, and
    // every vertex reads both sides in its own coordinates, so no share changes across the plane.
    for (const mirrored of [false, true]) {
      const flip = (q: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        mirrored ? [q[0], q[1], -q[2]] : q;
      const sideChain: AutoMovieVector3Tuple[] = chain.map(flip);
      const sideRivals: AutoMovieVector3Tuple[][] = rivals.map(
        (r: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => r.map(flip),
      );
      const sidePivot: AutoMovieVector3Tuple = sideChain[0]!;
      const sideTurn: AutoMovieMatrix3Tuple = mirrored
        ? humanSegmentFrameMultiply(
            MIRROR,
            humanSegmentFrameMultiply(turn, MIRROR),
          )
        : turn;
      const axis: AutoMovieVector3Tuple = humanSegmentFrameUnit(
        AutoMovieEngineSolidVector.sub(sideChain[1]!, sideChain[0]!),
      );
      for (let v: number = 0; v < count; ++v) {
        if (!own[v]) continue;
        const p: AutoMovieVector3Tuple = point(v);
        const contest: number =
          Math.min(
            ...sideRivals.map(
              (r: AutoMovieVector3Tuple[], k: number): number =>
                distance(p, r) / rivalRadii[k]!,
            ),
          ) -
          distance(p, sideChain) / radius;
        const run: number =
          AutoMovieEngineSolidVector.dot(
            AutoMovieEngineSolidVector.sub(p, sidePivot),
            axis,
          ) / radius;
        const share: number = contestShare(contest) * runShare(run);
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

/**
 * The share a step gives at a value of its own measure.
 */
function prepareStep(
  { at, half }: IStep,
  ramp: (x: number) => number,
): (x: number) => number {
  return (x: number): number =>
    ramp(Math.max(-1, Math.min(1, (x - at) / half)));
}

/** The reflection in the median plane `z = 0`. */
const MIRROR: AutoMovieMatrix3Tuple = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];

/** A point's least distance to a polyline. */
function distance(
  p: AutoMovieVector3Tuple,
  points: readonly AutoMovieVector3Tuple[],
): number {
  let least: number = Infinity;
  for (let i: number = 1; i < points.length; ++i) {
    const a: AutoMovieVector3Tuple = points[i - 1]!;
    const e: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      points[i]!,
      a,
    );
    const t: number = Math.max(
      0,
      Math.min(
        1,
        AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, a), e) / AutoMovieEngineSolidVector.dot(e, e),
      ),
    );
    least = Math.min(least, Math.hypot(...AutoMovieEngineSolidVector.sub(AutoMovieEngineSolidVector.sub(p, a), AutoMovieEngineSolidVector.scale(e, t))));
  }
  return least;
}
