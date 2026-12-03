import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { AutoMovieHumanSkinStep } from "../skeleton/AutoMovieHumanSkinStep";
import { AutoMovieHumanF1Placement } from "./AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "./AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";

/**
 * F1's neutral reached from its built skin by weighted binds.
 *
 * The figure is built once, with the joints whose turn to neutral would break a
 * connection on their reference mounts (`AutoMovieHumanF1Placement.NEUTRAL`),
 * and each of those joints then moves the realized skin by every vertex's share
 * of its rigid turn, as a linear-blend skin does. Mature human rigs work this
 * way: MakeHuman, MPFB2 and MetaHuman build at one bind pose and pose by
 * skinning with helpers and correctives; none rebuilds the geometry per pose.
 *
 * A joint's share comes from the figure's own centres. The moving chain and its
 * rivals contest each vertex by capsule distance over each capsule's skin depth
 * at its first segment's middle, and the share is in addition stepped along the
 * moving chain's first segment. Both steps are the quintic
 * (`AutoMovieHumanSkinStep.prepareRamp`), and each joint's two middles and half widths
 * are MPFB2's own: the least-squares fit of this share to the weights of its
 * default rig (`weights.default.json`, CC0) on the HM08 base mesh, the joint's
 * bone and all below it against the rest, read with that mesh's own joint
 * centres and skin depths. The twin, on the far side of the median plane, takes
 * the mirrored turn.
 */
export namespace AutoMovieHumanF1Bind {
  /** One joint's bind. */
  export interface IJoint {
    /** The joint, for receipts. */
    name: string;

    /**
     * The moving chain from the joint, datum names; its first point is the
     * pivot.
     */
    chain: string[];

    /**
     * The rival chains, datum names; a name ending in `'` is read in the twin,
     * mirrored.
     */
    rivals: string[][];

    /** The owners whose skin it may move. */
    owners: RegExp;

    /** The contest's step, skin depths in favour of the moving chain. */
    contest: IStep;

    /**
     * The step along the moving chain's first segment from the joint, in the
     * moving chain's skin depths.
     */
    along: IStep;
  }

  /** One quintic step. */
  export interface IStep {
    /** Where the share is a half. */
    at: number;

    /** Half the width it rises over. */
    half: number;
  }

  /**
   * The thumb's carpometacarpal: the thumb against the palm, each finger and
   * the forearm, over the limb's own skin (the hand, its digits, their
   * blends and the wrist, never the thigh beside it), stepped along the
   * metacarpal past the joint. Fit to MPFB2 within
   * 0.099 over the 104 hand vertices it shares.
   */
  export const THUMB: IJoint = {
    name: "thumb.metacarpal",
    chain: ["thumb1", "thumb2", "thumb3", "thumbEnd"],
    rivals: [
      ["hand", "middle1"],
      ["lowerarm", "hand"],
      ...["index", "middle", "ring", "pinky"].map((f: string): string[] => [
        f + "1",
        f + "2",
        f + "3",
        f + "End",
      ]),
    ],
    owners:
      /^(hand|finger\.\w+|root\.finger\.\w+|wrist\.arm)(\.mirror)?$/,
    contest: { at: -0.94, half: 1.31 },
    along: { at: -1.68, half: 2.78 },
  };

  /**
   * The glenohumeral joint: the arm's chain against the trunk's axis and both
   * legs, over every owner but the head's. Fit to MPFB2 within 0.081 over 415
   * vertices.
   */
  export const SHOULDER: IJoint = {
    name: "humerus",
    chain: ["upperarm", "lowerarm", "hand", "middle1"],
    rivals: [
      ["axisFloor", "axisCrown"],
      ["thigh", "calf", "foot"],
      ["thigh'", "calf'", "foot'"],
    ],
    owners:
      /^(?!(head|nose|auricle|nostril|cut\.nostril|band\.(nose|auricle)))/,
    contest: { at: 0.77, half: 2.73 },
    along: { at: -2.1, half: 6.67 },
  };

  /** The arms' chains, the stored side's and the twin's, as rivals of the legs. */
  const ARMS: string[][] = [
    ["upperarm", "lowerarm", "hand", "middle1"],
    ["upperarm'", "lowerarm'", "hand'", "middle1'"],
  ];

  /** Every owner but the head's. */
  const BODY: RegExp =
    /^(?!(head|nose|auricle|nostril|cut\.nostril|band\.(nose|auricle)))/;

  /** The leg's own skin below the trunk: the leg, the toes and their blends. */
  const FOOT: RegExp =
    /^(leg|toe\.\w+|root\.toe\.\w+)(\.mirror)?$/;

  /**
   * The hip: the leg's chain against the trunk's axis, the other leg and both
   * arms, over every owner but the head's. Fit to MPFB2 within 0.086 over 352
   * vertices. Bound before the shoulder, while the arms stand
   * clear of the thighs.
   */
  export const HIP: IJoint = {
    name: "femur",
    chain: ["thigh", "calf", "foot", "footBall"],
    rivals: [["axisFloor", "axisCrown"], ["thigh'", "calf'", "foot'"], ...ARMS],
    owners: BODY,
    contest: { at: -0.38, half: 1.77 },
    along: { at: 0.15, half: 2.66 },
  };

  /**
   * The ankle: the foot's chain against the shank, over the leg's own skin. Fit
   * to MPFB2 within 0.143 over 222 vertices.
   */
  export const ANKLE: IJoint = {
    name: "foot",
    chain: ["foot", "footBall", "footEnd"],
    rivals: [["thigh", "calf", "foot"]],
    owners: FOOT,
    contest: { at: -1.16, half: 1.91 },
    along: { at: -1.42, half: 0.72 },
  };

  /**
   * The joints the neutral binds, child before parent, the legs before the arms
   * come down beside them. The toes are built on their reference mounts and
   * stay there: the reference stands with the toes on the floor, which is the
   * standing neutral's contact, and binding their straightening sheared the
   * plantar webs between neighbours.
   */
  export const NEUTRAL: readonly IJoint[] = [ANKLE, HIP, THUMB, SHOULDER];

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
  export function apply(
    built: IAutoMovieHumanF1.IAssembly,
    target: (name: string) => AutoMovieMatrix3Tuple,
    mesh: Pick<
      IAutoMovieConstructionRealization.IMesh,
      "positions" | "coordinates" | "owners"
    >,
    joints: readonly IJoint[] = NEUTRAL,
  ): {
    positions: Float64Array;
    moved: { name: string; moved: number; full: number; degrees: number }[];
  } {
    const positions: Float64Array = Float64Array.from(mesh.positions);
    const count: number = positions.length / 3;
    const ramp: (x: number) => number = AutoMovieHumanSkinStep.prepareRamp();
    const owner = (v: number): string => mesh.owners[mesh.coordinates[3 * v]!]!;
    const at = (name: string): AutoMovieVector3Tuple => {
      const twin: boolean = name.endsWith("'");
      const p: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.scale(
        AutoMovieHumanF1Placement.point(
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
        AutoMovieHumanF1Placing.CHAIN.find(
          (segment: IAutoMovieHumanSegmentJoint): boolean =>
            segment.name === joint.name,
        )?.parent;
      if (parent === undefined || parent === null)
        throw new Error("f1 bind: " + joint.name + " has no parent segment");
      // The turn the target rotation adds, in the figure's frame: A_parent R A_joint^T.
      const turn: AutoMovieMatrix3Tuple = AutoMovieHumanSegmentFrame.multiply(
        AutoMovieHumanSegmentFrame.matrix(built.frames.get(parent)!),
        AutoMovieHumanSegmentFrame.multiply(
          target(joint.name),
          AutoMovieHumanSegmentFrame.transpose(
            AutoMovieHumanSegmentFrame.matrix(frame),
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
        const centre: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.scale(
          AutoMovieHumanSegmentFrame.add(points[0]!, points[1]!),
          0.5,
        );
        let least: number = Infinity;
        for (let v: number = 0; v < count; ++v)
          if (own[v] && positions[3 * v + 2]! >= 0)
            least = Math.min(least, Math.hypot(...AutoMovieHumanSegmentFrame.sub(point(v), centre)));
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
          ? AutoMovieHumanSegmentFrame.multiply(
              MIRROR,
              AutoMovieHumanSegmentFrame.multiply(turn, MIRROR),
            )
          : turn;
        const axis: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
          AutoMovieHumanSegmentFrame.sub(sideChain[1]!, sideChain[0]!),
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
            AutoMovieHumanSegmentFrame.dot(
              AutoMovieHumanSegmentFrame.sub(p, sidePivot),
              axis,
            ) / radius;
          const share: number = contestShare(contest) * runShare(run);
          if (share <= 0) continue;
          const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.add(
            p,
            AutoMovieHumanSegmentFrame.scale(
              AutoMovieHumanSegmentFrame.sub(
                AutoMovieHumanSegmentFrame.add(
                  sidePivot,
                  AutoMovieHumanSegmentFrame.multiplyVector(
                    sideTurn,
                    AutoMovieHumanSegmentFrame.sub(p, sidePivot),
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

  /*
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
      const e: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
        points[i]!,
        a,
      );
      const t: number = Math.max(
        0,
        Math.min(
          1,
          AutoMovieHumanSegmentFrame.dot(AutoMovieHumanSegmentFrame.sub(p, a), e) / AutoMovieHumanSegmentFrame.dot(e, e),
        ),
      );
      least = Math.min(least, Math.hypot(...AutoMovieHumanSegmentFrame.sub(AutoMovieHumanSegmentFrame.sub(p, a), AutoMovieHumanSegmentFrame.scale(e, t))));
    }
    return least;
  }
}
