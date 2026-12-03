import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditLimits } from "../../audit/internal/AutoMovieMotionHumanAuditLimits";
import { HUMAN_ARM_OBSTACLE_BONES_TRUNK } from "../../posture/internal/HUMAN_ARM_OBSTACLE_BONES_TRUNK";
import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

export namespace floorArmRoom {
  /*
   * The trunk as a constraint on a floor law's way between two of its postures.
   * Arm angles blended between two postures can carry a forearm through the body
   * deeper than either end holds it: rolling from the back onto a side, the lower
   * elbow bends before the shoulder has brought the arm forward, and the forearm
   * passes through the belly; the same happens lowering into prone and into a
   * cross-legged seat. A person lets that elbow out instead. So an arm whose room
   * (`HumanArmClearance.prepareRoom`) exceeds the ends' room blended by the same
   * weight takes the least turn at the shoulder and the elbow that brings it back
   * within it (`HumanArmClearance.prepareCleared`); an arm no deeper than its ends is left as
   * blended.
   */

  /*
   * The fewest shares of a key-to-key blend read once to find whether any arm
   * leaves its room.
   */
  const SCAN: number = 16;
  /*
   * The shares a blend's scan reads, enough that no arm can sink, between two of
   * them, more than the audit's self-penetration allowance
   * (`AutoMovieMotionHumanAuditLimits.tangle`, 10 mm) deeper into the trunk, a
   * thigh or the other arm than it lies at the nearer one; never fewer than
   * `SCAN`.
   *
   * A floor law blends its keys linearly in clinical joint angles
   * (`prepareHumanShapeBlend`) and carries the whole body rigidly, which moves
   * nothing against itself. Over the whole blend a joint turns by at most the sum
   * of its three angle differences, and its turn moves a point it carries,
   * relative to every point it does not, no faster than that turn times the
   * point's distance from the joint. That distance never exceeds the joint's
   * reach: the sum of the joint-to-joint lengths down the chain to the farthest
   * arm or obstacle collider it carries, plus that collider's extent from its own
   * joint, the same in every pose. So the depth of any arm collider in any
   * obstacle changes, per unit of blend weight, by at most the sum over the
   * joints of turn times reach, `L`, and between readings 1/N apart a dip is at
   * most L/(2N) deeper than the shallower reading around it: N is the least count
   * that keeps that within the allowance.
   */
  function prepareSamples(
    reached: readonly IJointReach[],
  ): (
    from: IAutoMovieMotionHumanPosture,
    to: IAutoMovieMotionHumanPosture,
  ) => number {
    const allowance: number = 2 * AutoMovieMotionHumanAuditLimits.tangle;
    return (
      from: IAutoMovieMotionHumanPosture,
      to: IAutoMovieMotionHumanPosture,
    ): number => {
      let rate: number = 0;
      const fromAngles: Readonly<Record<string, JointAngles | undefined>> =
        from.joints;
      const toAngles: Readonly<Record<string, JointAngles | undefined>> =
        to.joints;
      for (const { bone, reach } of reached) {
        const a: JointAngles = fromAngles[bone] ?? ZERO;
        const b: JointAngles = toAngles[bone] ?? ZERO;
        rate +=
          (((Math.abs(a[0] - b[0]) +
            Math.abs(a[1] - b[1]) +
            Math.abs(a[2] - b[2])) *
            Math.PI) /
            180) *
          reach;
      }
      return Math.max(SCAN, Math.ceil(rate / allowance));
    };
  }

  /*
   * The angles of a joint a posture leaves out.
   */
  const ZERO: readonly [0, 0, 0] = [0, 0, 0];

  /*
   * The colliders the arm room reads: the trunk, the thighs and both arms.
   */
  const READ: readonly string[] = [
    ...HUMAN_ARM_OBSTACLE_BONES_TRUNK,
    "leftUpperLeg",
    "rightUpperLeg",
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ];

  /*
   * Read a body's joint reaches from its profile at rest: for each joint that
   * carries some but not all of the read colliders, the longest chain length from
   * it to a read collider's farthest bound, metres.
   */
  function reaches(
    body: Pick<IAutoMovieMotionHumanBody, "profile">,
  ): IJointReach[] {
    const { segments, joints }: IAutoMovieMotionHumanBody["profile"] =
      body.profile;
    // Each joint's child segment, whether its collider is read, and the joints
    // its child carries: the profile's names resolved once.
    const links: ILink[] = joints.map(
      (joint): ILink => ({
        joint,
        segment: segments.find(
          (segment): boolean => segment.bone === joint.child,
        )!,
        read: READ.includes(joint.child),
        below: [],
      }),
    );
    for (const link of links)
      link.below.push(
        ...links.filter(
          (other: ILink): boolean => other.joint.parent === link.joint.child,
        ),
      );
    function anchor({ joint, segment }: ILink): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        segment.neutral.position,
        AutoMovieEngineQuaternion.rotateVector(
          segment.neutral.rotation,
          joint.childFrame.position,
        ),
      );
    }
    // A segment's own reach: the farthest corner of its colliders' bounds
    // from its joint.
    function extent(link: ILink): number {
      const from: IAutoMovieVector3 = anchor(link);
      let out: number = 0;
      for (const shape of link.segment.shapes) {
        const box = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(
          link.segment.neutral,
        );
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z])
              out = Math.max(
                out,
                AutoMovieEngineVector3.distance(from, { x, y, z }),
              );
      }
      return out;
    }
    // The reach of the joint into a segment: its read collider's extent and,
    // through each child joint, the length to it plus that joint's reach.
    function reach(link: ILink): number {
      let out: number = link.read ? extent(link) : 0;
      for (const child of link.below) {
        const below: number = reach(child);
        if (below > 0)
          out = Math.max(
            out,
            AutoMovieEngineVector3.distance(anchor(link), anchor(child)) + below,
          );
      }
      return out;
    }
    function carried(link: ILink): number {
      return link.below.reduce(
        (count: number, child: ILink): number => count + carried(child),
        link.read ? 1 : 0,
      );
    }
    const out: IJointReach[] = [];
    for (const link of links) {
      const count: number = carried(link);
      if (count === 0 || count === READ.length) continue;
      out.push({ bone: link.joint.child, reach: reach(link) });
    }
    return out;
  }

  /*
   * A profile joint with its child segment.
   */
  interface ILink {
    /*
     * The joint.
     */
    joint: IAutoMovieMotionHumanBody["profile"]["joints"][number];

    /*
     * The segment it carries.
     */
    segment: IAutoMovieMotionHumanBody["profile"]["segments"][number];

    /*
     * Whether the arm room reads that segment's colliders.
     */
    read: boolean;

    /*
     * The joints that segment carries.
     */
    below: ILink[];
  }

  /*
   * The posture with each arm kept within its allowed room.
   */
  function prepareCleared(
    body: IAutoMovieMotionHumanBody,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    allowed: Readonly<Rooms>,
  ) => IAutoMovieMotionHumanPosture {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const leftRoom: ReturnType<typeof HumanArmClearance.prepareRoom> =
      HumanArmClearance.prepareRoom(body, "left");
    const rightRoom: ReturnType<typeof HumanArmClearance.prepareRoom> =
      HumanArmClearance.prepareRoom(body, "right");
    const leftCleared: ReturnType<typeof HumanArmClearance.prepareCleared> =
      HumanArmClearance.prepareCleared(body, "left");
    const rightCleared: ReturnType<typeof HumanArmClearance.prepareCleared> =
      HumanArmClearance.prepareCleared(body, "right");
    const leftPosed: ReturnType<typeof HumanArmClearance.preparePosed> =
      HumanArmClearance.preparePosed("left");
    return (
      posture: IAutoMovieMotionHumanPosture,
      allowed: Readonly<Rooms>,
    ): IAutoMovieMotionHumanPosture => {
      const pose: IAutoMoviePose = resolve(posture).pose;
      const leftArm: IAutoMovieMotionHumanArmClearance.IArm = armsOf(pose).left;
      const left: IAutoMovieMotionHumanArmClearance.IArm | undefined =
        leftRoom(pose, leftArm) <= allowed.left
          ? undefined
          : leftCleared(allowed.left)(pose, leftArm);
      // The right arm reads the pose the left one was written into.
      const turned: IAutoMoviePose =
        left === undefined ? pose : leftPosed(pose, left);
      const rightArm: IAutoMovieMotionHumanArmClearance.IArm =
        armsOf(turned).right;
      const right: IAutoMovieMotionHumanArmClearance.IArm | undefined =
        rightRoom(turned, rightArm) <= allowed.right
          ? undefined
          : rightCleared(allowed.right)(turned, rightArm);
      return left === undefined && right === undefined
        ? posture
        : {
            ...posture,
            joints: {
              ...posture.joints,
              ...(left === undefined
                ? {}
                : { leftUpperArm: left.upper, leftLowerArm: left.lower }),
              ...(right === undefined
                ? {}
                : { rightUpperArm: right.upper, rightLowerArm: right.lower }),
            },
          };
    };
  }

  /*
   * The room each arm of a posture lacks, degrees.
   */
  function prepareRooms(
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture) => Rooms {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const leftRoom: ReturnType<typeof HumanArmClearance.prepareRoom> =
      HumanArmClearance.prepareRoom(body, "left");
    const rightRoom: ReturnType<typeof HumanArmClearance.prepareRoom> =
      HumanArmClearance.prepareRoom(body, "right");
    return (posture: IAutoMovieMotionHumanPosture): Rooms => {
      const pose: IAutoMoviePose = resolve(posture).pose;
      const { left, right }: IArms = armsOf(pose);
      return {
        left: leftRoom(pose, left),
        right: rightRoom(pose, right),
      };
    };
  }

  /*
   * Both arms' clinical angles as a resolved pose displays them, in one pass over
   * its joints.
   */
  function armsOf(pose: IAutoMoviePose): IArms {
    const arms: IArms = {
      left: { upper: ZERO, lower: ZERO, hand: ZERO },
      right: { upper: ZERO, lower: ZERO, hand: ZERO },
    };
    // A pose lists one joint of each name, so the order of the walk decides
    // nothing; from the last joint back, of two of a name the first would hold.
    for (let place: number = pose.joints.length - 1; place >= 0; --place) {
      const joint: IAutoMoviePose["joints"][number] = pose.joints[place]!;
      const address: ArmJointAddress | undefined = ARM_JOINTS[joint.bone];
      if (address === undefined) continue;
      const [side, part] = address;
      arms[side][part] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    }
    return arms;
  }

  /* A displayed arm joint's address in the two clinical arm frames. */
  type ArmJointAddress = readonly [
    AutoMovieHumanSide,
    keyof IAutoMovieMotionHumanArmClearance.IArm,
  ];

  const ARM_JOINTS: Partial<
    Record<IAutoMoviePose["joints"][number]["bone"], ArmJointAddress>
  > = {
    leftUpperArm: ["left", "upper"],
    leftLowerArm: ["left", "lower"],
    leftHand: ["left", "hand"],
    rightUpperArm: ["right", "upper"],
    rightLowerArm: ["right", "lower"],
    rightHand: ["right", "hand"],
  };

  /*
   * Prepare the clearance of one floor law's key-to-key blends.
   *
   * Each blend's two keys and evenly spaced blends between them are read here,
   * as many as `samples` shows keep any dip between two readings within the
   * audit's self-penetration allowance; a blend whose arms stay within their
   * allowance at every one of those is left exactly as blended, so only a blend
   * that carries an arm through the body pays a posture resolve per query.
   * Parameter body: The body.
   * Parameter keys: Each blend's posture at a weight, in the law's key order, the
   * reader the blend is read by.
   * Returns: Each blend's reader at a weight, in the same order, with its arms
   * kept within the keys' blended room.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    keys: readonly ((weight: number) => IAutoMovieMotionHumanPosture)[],
  ): ((weight: number) => IAutoMovieMotionHumanPosture)[] {
    const samples: ReturnType<typeof prepareSamples> = prepareSamples(
      reaches(body),
    );
    const rooms: (posture: IAutoMovieMotionHumanPosture) => Rooms =
      prepareRooms(body);
    const cleared: ReturnType<typeof prepareCleared> = prepareCleared(body);
    return keys.map(
      (
        keyed: (weight: number) => IAutoMovieMotionHumanPosture,
      ): ((weight: number) => IAutoMovieMotionHumanPosture) => {
        const first: IAutoMovieMotionHumanPosture = keyed(0);
        const last: IAutoMovieMotionHumanPosture = keyed(1);
        const from: Rooms = rooms(first);
        const to: Rooms = rooms(last);
        const left: number = to.left - from.left;
        const right: number = to.right - from.right;
        function allowed(weight: number): Rooms {
          return {
            left: from.left + left * weight,
            right: from.right + right * weight,
          };
        }
        const count: number = samples(first, last);
        let flagged: boolean = false;
        for (let i: number = 1; i < count && !flagged; i++) {
          const weight: number = i / count;
          const read: Rooms = rooms(keyed(weight));
          const limit: Rooms = allowed(weight);
          flagged = read.left > limit.left || read.right > limit.right;
        }
        return flagged
          ? (weight: number): IAutoMovieMotionHumanPosture => {
              const posture: IAutoMovieMotionHumanPosture = keyed(weight);
              return weight <= 0 || weight >= 1
                ? posture
                : cleared(posture, allowed(weight));
            }
          : keyed;
      },
    );
  }

  /*
   * The evenly spaced shares of a blend between two postures a reading keeps
   * every arm within the audit's self-penetration allowance between
   * (`samples`): never fewer than `SCAN`.
   * Parameter body: The body's physical profile, whose rest segments and joints
   * give each joint's reach.
   * Returns: The reader of the count of intervals, at the blend's first posture
   * and its last.
   */
  export function count(
    body: Pick<IAutoMovieMotionHumanBody, "profile">,
  ): (
    from: IAutoMovieMotionHumanPosture,
    to: IAutoMovieMotionHumanPosture,
  ) => number {
    return prepareSamples(reaches(body));
  }

  /*
   * Both arms' angles.
   */
  interface IArms {
    left: IAutoMovieMotionHumanArmClearance.IArm;
    right: IAutoMovieMotionHumanArmClearance.IArm;
  }

  /*
   * Arm rooms by side, degrees.
   */
  interface Rooms {
    left: number;
    right: number;
  }

  /*
   * A joint's three clinical angles, degrees.
   */
  type JointAngles = readonly [number, number, number];

  /*
   * A profile joint's furthest carried collider.
   */
  interface IJointReach {
    /*
     * The child bone's declared profile identity.
     */
    bone: string;

    /*
     * The maximum carried distance from the joint, metres.
     */
    reach: number;
  }
}
