import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { AutoMovieHumanJointTransition } from "../skeleton/AutoMovieHumanJointTransition";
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
 * at its first segment's middle; where the joint also turns the skin across its
 * own section, the share is in addition stepped along the moving bone past the
 * joint. Both steps are the quintic (`AutoMovieHumanSkinStep.ramp`) over the
 * half width the joint transition's stretch bound asks for at the turn theta
 * (`AutoMovieHumanJointTransition`): `4 tan(theta / 4) SLOPE / (STRETCH - 1)`
 * skin depths. The twin, on the far side of the median plane, takes the
 * mirrored turn.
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

    /**
     * The turn's angle the stretch bound is read at, radians; the joint's own
     * turn when absent.
     */
    largest?: number;

    /**
     * The turn the step along the bone is sized at, radians, when it differs
     * from `largest`: the joint's whole range, so the turn spreads over the cap
     * as the bone's own flesh does, while the contest against the trunk stays
     * at `largest`.
     */
    alongLargest?: number;

    /**
     * Whether the share is also stepped along the moving chain's first segment
     * past the joint.
     */
    along: boolean;
  }

  /**
   * The thumb's carpometacarpal: the thumb against the palm, each finger and
   * the forearm, over the limb's own skin (the hand, its digits, their bands
   * and blends and the wrist, never the thigh beside it). Its largest turn is
   * an ESTIMATE: the 60 degree abduction channel (`AutoMovieHumanPoseChannels`)
   * past the 10 degree neutral turn. MakeHuman's CC0 weights give the thumb
   * metacarpal about half of the thenar's root, as this contest does.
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
      /^(hand|finger\.\w+|band\.finger\.\w+|web\.finger\.thumb|wrist\.arm)(\.mirror)?$/,
    largest: (70 * Math.PI) / 180,
    along: false,
  };

  /**
   * The glenohumeral joint: the arm's chain against the trunk's axis and both
   * legs, over every owner but the head's, stepped along the humerus past the
   * joint at its own turn.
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
      /^(?!(head|nose|plate|helix|antihelix|concha|nostril|ridge\.|root\.plate|cut\.concha|cut\.nostril|band\.nose))/,
    along: true,
    // Shoulder flexion's 170.4 degrees (`AutoMovieHumanPoseChannels`); sized
    // at the bind's own 36.5 degrees, the step wrinkled the deltoid's cap.
    alongLargest: (170.4 * Math.PI) / 180,
  };

  /** The arms' chains, the stored side's and the twin's, as rivals of the legs. */
  const ARMS: string[][] = [
    ["upperarm", "lowerarm", "hand", "middle1"],
    ["upperarm'", "lowerarm'", "hand'", "middle1'"],
  ];

  /** Every owner but the head's. */
  const BODY: RegExp =
    /^(?!(head|nose|plate|helix|antihelix|concha|nostril|ridge\.|root\.plate|cut\.concha|cut\.nostril|band\.nose))/;

  /** The leg's own skin below the trunk: the leg, the toes and their bands. */
  const FOOT: RegExp =
    /^(leg|toe\.\w+|band\.toe\.\w+|web\.toe\.\w+)(\.mirror)?$/;

  /**
   * The hip: the leg's chain against the trunk's axis, the other leg and both
   * arms, over every owner but the head's, stepped along the femur past the
   * joint at its own turn. Bound before the shoulder, while the arms stand
   * clear of the thighs.
   */
  export const HIP: IJoint = {
    name: "femur",
    chain: ["thigh", "calf", "foot", "footBall"],
    rivals: [["axisFloor", "axisCrown"], ["thigh'", "calf'", "foot'"], ...ARMS],
    owners: BODY,
    largest: (132.1 * Math.PI) / 180,
    along: true,
  };

  /**
   * The ankle: the foot's chain against the shank, over the leg's own skin,
   * stepped along the foot past the joint. The leg's joints' transitions are
   * sized at their largest channel (`AutoMovieHumanPoseChannels`: hip flexion
   * 132.1, ankle plantarflexion 58.35 degrees); sized at the neutral's turns of
   * a few degrees they were creases.
   */
  export const ANKLE: IJoint = {
    name: "foot",
    chain: ["foot", "footBall", "footEnd"],
    rivals: [["thigh", "calf", "foot"]],
    owners: FOOT,
    largest: (58.35 * Math.PI) / 180,
    along: true,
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
   * @evidence contracts/development/implementation.md#principled-implementation A capsule contest of the figure's own chains with stretch-bounded quintic steps, each joint's rigid turn blended linearly.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One share rule; each joint states only its chains, owners and whether it steps along its bone.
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
        AutoMovieHumanSegmentFrame.multiply(target(joint.name), AutoMovieHumanSegmentFrame.transpose(AutoMovieHumanSegmentFrame.matrix(frame))),
      );
      const theta: number = Math.acos(
        Math.max(
          -1,
          Math.min(1, (turn[0][0] + turn[1][1] + turn[2][2] - 1) / 2),
        ),
      );
      const halfWidth = (angle: number): number =>
        (4 * Math.tan(angle / 4) * AutoMovieHumanSkinStep.SLOPE) /
        (AutoMovieHumanJointTransition.STRETCH - 1);
      const width: number = halfWidth(joint.largest ?? theta);
      const alongWidth: number = halfWidth(
        joint.alongLargest ?? joint.largest ?? theta,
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
          ? AutoMovieHumanSegmentFrame.multiply(MIRROR, AutoMovieHumanSegmentFrame.multiply(turn, MIRROR))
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
          const side: number = AutoMovieHumanSkinStep.ramp(
            Math.max(-1, Math.min(1, contest / width)),
          );
          const step: number = joint.along
            ? AutoMovieHumanSkinStep.ramp(
                Math.max(
                  -1,
                  Math.min(
                    1,
                    AutoMovieHumanSegmentFrame.dot(AutoMovieHumanSegmentFrame.sub(p, sidePivot), axis) / (alongWidth * radius),
                  ),
                ),
              )
            : 1;
          const share: number = side * step;
          if (share <= 0) continue;
          const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.add(
            p,
            AutoMovieHumanSegmentFrame.scale(
              AutoMovieHumanSegmentFrame.sub(
                AutoMovieHumanSegmentFrame.add(
                  sidePivot,
                  AutoMovieHumanSegmentFrame.multiplyVector(sideTurn, AutoMovieHumanSegmentFrame.sub(p, sidePivot)),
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
      const e: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(points[i]!, a);
      const t: number = Math.max(
        0,
        Math.min(1, AutoMovieHumanSegmentFrame.dot(AutoMovieHumanSegmentFrame.sub(p, a), e) / AutoMovieHumanSegmentFrame.dot(e, e)),
      );
      least = Math.min(least, Math.hypot(...AutoMovieHumanSegmentFrame.sub(AutoMovieHumanSegmentFrame.sub(p, a), AutoMovieHumanSegmentFrame.scale(e, t))));
    }
    return least;
  }
}
