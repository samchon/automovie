import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsChains,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { humanGripRestOverlap } from "./humanGripRestOverlap";

/*
 * A hand closing on an object: which digits close for a grip kind, each digit's
 * phalanges as the body's own colliders, and the finger angles at contact,
 * solved, never authored.
 *
 * Closure is the engine's `AutoMovieEngineKinematicsChains.curlChainUntilContact` (the auto-grasp stopping rule
 * of Miller and Allen 2004, IEEE Robot. Autom. Mag. 11(4):110): the digits
 * named by the grip kind close proximal to distal until each phalanx first
 * touches the object, the four fingers before the thumb so the thumb closes
 * over them as in a power grip (Napier 1956; the Cutkosky and Feix oppositions
 * the grip kinds name):
 *
 * - `power`, `lateral` and `two-hand`: the four fingers, then the thumb;
 * - `hook`: the four fingers, the thumb left relaxed;
 * - `precision`: the thumb, the index and the middle finger, the ring and little
 *   fingers tucked (`TUCKED`).
 *
 * The digits curl one at a time in closing order, each against the object and
 * the phalanges of every digit already closed, so no finger folds through a
 * neighbour; another hand's phalanges (`others`) are obstacles to every digit.
 * The adjacent knuckle capsules keep their anatomical overlap from the neutral
 * hand. A hook that starts obstructed may spread the closing finger within ROM.
 *
 * The curl runs on the hand alone, from its rest or from the open shape a law
 * passes (an offered hand opens its thumb before it closes), with the object
 * carried into the rest hand's frame by the planned grasp (the hand's world
 * wrist and rotation), so the angles depend only on where the object sits in
 * the hand, which a grip keeps fixed, and are computed once per grasp. Each
 * chain reads the profile's phalanx capsules and distal core tip, each phalanx
 * closing at its own capsule's radius, so a proximal phalanx wider than the
 * distal one stops at its own surface. Missing digit capsules are refused
 * rather than replaced with guessed thickness. A power grip on a bar (the
 * capsule the grasp lays its palm on, `barLine`) wraps it along its line
 * across the palm, however obliquely the
 * grasp lays it: each finger closes in the plane square to the bar, its
 * knuckle abducted within its range (`wrapped`), and a thumb that would start
 * inside the bar starts from its base opened (`clearThumb`).
 */
export namespace HumanGrip {
  /*
   * The digits that close for each grip kind, in closing order.
   */
  export const CLOSING: Readonly<
    Record<AutoMovieGripKind, readonly IAutoMovieMotionHumanGrip.Digit[]>
  > = {
    power: ["Index", "Middle", "Ring", "Little", "Thumb"],
    lateral: ["Index", "Middle", "Ring", "Little", "Thumb"],
    "two-hand": ["Index", "Middle", "Ring", "Little", "Thumb"],
    hook: ["Index", "Middle", "Ring", "Little"],
    precision: ["Thumb", "Index", "Middle"],
  };

  /*
   * The digits a grip kind leaves idle but tucks, curled after the closing
   * digits until each phalanx meets the object or the digit closes into the
   * palm. A pinch's ring and little fingers left straight reach past the small
   * item into the surface it rests on (a die pinched from a bench put them
   * 26 mm into the bench), so they fold out of the way within the hand.
   */
  export const TUCKED: Readonly<
    Record<AutoMovieGripKind, readonly IAutoMovieMotionHumanGrip.Digit[]>
  > = {
    power: [],
    lateral: [],
    "two-hand": [],
    hook: [],
    precision: ["Ring", "Little"],
  };

  /*
   * A digit's bones, proximal to distal.
   * Parameter side: The hand.
   * Parameter digit: The digit.
   * Returns: The three bones.
   */
  export function bones(
    side: AutoMovieHumanSide,
    digit: IAutoMovieMotionHumanGrip.Digit,
  ): AutoMovieHumanoidBone[] {
    return AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`);
  }

  /*
   * A digit's curl chain from its declared capsules: each phalanx's own radius
   * and the distal capsule's far core end in the distal bone's frame.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter digit: The digit.
   * Returns: The chain.
   * When the profile declares no capsule on a phalanx of the
   * digit.
   */
  export function chain(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    digit: IAutoMovieMotionHumanGrip.Digit,
  ): IAutoMovieCurlChainUntilContact.IChain {
    const list: AutoMovieHumanoidBone[] = bones(side, digit);
    function capsule(
      bone: AutoMovieHumanoidBone,
    ): Extract<IAutoMoviePhysicalShape, IChainCapsule> {
      const shape: IAutoMoviePhysicalShape | undefined = body.profile.segments
        .find((s: IAutoMoviePhysicalSegment): boolean => s.bone === bone)
        ?.shapes.find(
          (s: IAutoMoviePhysicalShape): boolean => s.kind === "capsule",
        );
      if (shape === undefined || shape.kind !== "capsule")
        throw new Error(
          `The body's profile declares no capsule on ${bone}; a grasp needs its digits' colliders`,
        );
      return shape;
    }
    const distal: Extract<IAutoMoviePhysicalShape, IChainDistal> = capsule(
      list[2]!,
    );
    return {
      bones: list,
      tip: AutoMovieEngineVector3.add(
        distal.transform.position,
        AutoMovieEngineQuaternion.rotateVector(distal.transform.rotation, {
          x: 0,
          y: distal.halfLength,
          z: 0,
        }),
      ),
      radii: [
        capsule(list[0]!).radius,
        capsule(list[1]!).radius,
        distal.radius,
      ],
    };
  }

  /*
   * Close a hand's digits on an object. On a box thinner than the digits'
   * phalanges (a phone's case), a palm grip's digits close behind its face away
   * from the palm (`farFaces`). A thumb that would close from inside the
   * object closes from its base opened instead (`clearThumb`).
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter kind: The grip kind.
   * Parameter hand: The hand's planned world frame: its wrist joint and its
   * rotation from rest.
   * Parameter colliders: The object's colliders in the world at the grasp.
   * Parameter from: The digit angles the closure starts from, clinical degrees; the
   * rest hand when absent.
   * Parameter others: Another hand's phalanges in the world at the grasp, which
   * no digit closes into; none when absent.
   * Returns: The closed finger angles of that hand and each closing digit's
   * final gap, metres.
   */
  export function close(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    kind: AutoMovieGripKind,
    hand: IAutoMovieMotionHumanHand.IWrist,
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    from: IAutoMovieMotionHumanPosture["joints"] = {},
    others: readonly IAutoMovieCurlChainUntilContact.ICollider[] = [],
  ): IAutoMovieMotionHumanGrip.ICloseResult {
    // Carry the object into the rest hand's frame: rest = R0 R^-1 (world - W) + P0.
    const neutral: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(
        body,
        {
          skeleton: body.skeleton.id,
          root: null,
          joints: [],
        },
        undefined,
        new Set<AutoMovieHumanoidBone>([
          `${side}Hand`,
          ...WRAPPING.flatMap((digit) => bones(side, digit).slice(0, 2)),
        ]),
      );
    const rest: IAutoMovieResolvedBone = neutral.get(`${side}Hand`)!;
    const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rest.worldRotation,
      AutoMovieEngineQuaternion.inverse(hand.rotation),
    );
    const moved: IAutoMovieCurlChainUntilContact.ICollider[] = colliders.map(
      (
        c: IAutoMovieCurlChainUntilContact.ICollider,
      ): IAutoMovieCurlChainUntilContact.ICollider => ({
        shape: c.shape,
        frame: {
          position: AutoMovieEngineVector3.add(
            rest.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              carry,
              AutoMovieEngineVector3.subtract(c.frame.position, hand.point),
            ),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(carry, c.frame.rotation),
          ),
        },
      }),
    );
    // The closing digits first, then the tucked ones, whose gaps are no grip's.
    const closing: readonly IAutoMovieMotionHumanGrip.Digit[] = CLOSING[kind];
    const tucked: readonly IAutoMovieMotionHumanGrip.Digit[] = TUCKED[kind];
    const digits: readonly IAutoMovieMotionHumanGrip.Digit[] = [
      ...closing,
      ...tucked,
    ];
    const chains: IAutoMovieCurlChainUntilContact.IChain[] = digits.map(
      (
        d: IAutoMovieMotionHumanGrip.Digit,
      ): IAutoMovieCurlChainUntilContact.IChain => chain(body, side, d),
    );
    // Another hand's phalanges, carried into this rest hand's frame as the
    // object is, so no digit closes into them.
    const beside: IAutoMovieCurlChainUntilContact.ICollider[] = others.map(
      (
        c: IAutoMovieCurlChainUntilContact.ICollider,
      ): IAutoMovieCurlChainUntilContact.ICollider => ({
        shape: c.shape,
        frame: {
          position: AutoMovieEngineVector3.add(
            rest.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              carry,
              AutoMovieEngineVector3.subtract(c.frame.position, hand.point),
            ),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(carry, c.frame.rotation),
          ),
        },
      }),
    );
    // A slab held against the palm keeps the digits behind its far face; a
    // pinch or a hook takes a plate between digits on both its faces, so its
    // far face is where a digit closes (a shoe's heel counter pinched across
    // its wall).
    const stops: IAutoMovieCurlChainUntilContact.ICollider[] = PALMED.has(kind)
      ? farFaces(
          moved,
          rest.worldPosition,
          Math.max(
            ...chains.flatMap(
              (c: IAutoMovieCurlChainUntilContact.IChain): number[] => [
                ...c.radii,
              ],
            ),
          ),
          body.measure.hand,
        )
      : [];
    function curl(
      start: IAutoMovieMotionHumanPosture["joints"],
      curled: IAutoMovieCurlChainUntilContact.IChain,
      fixed: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    ): IAutoMovieCurlChainUntilContact.IResult {
      return AutoMovieEngineKinematicsChains.curlChainUntilContact({
        skeleton: body.skeleton,
        pose: {
          skeleton: body.skeleton.id,
          root: null,
          joints: (
            Object.entries(start) as [
              AutoMovieHumanoidBone,
              readonly [number, number, number],
            ][]
          ).map(
            ([bone, a]): IAutoMovieJointPose => ({
              bone,
              flexion: a[0],
              abduction: a[1],
              twist: a[2],
            }),
          ),
        },
        chains: [curled],
        colliders: [...moved, ...stops, ...beside, ...fixed],
        jointAxes: AutoMovieEngineHumanoidJointAxes,
        restFrames: AutoMovieEngineHumanoidRestFrame,
        topology: body.topology,
        resolution: body.poseResolution,
      });
    }
    // A power grip on a bar wraps the bar along its line across the palm
    // (`wrapped`). A thumb that would start inside the part, in any grip,
    // starts from its base opened instead (`clearThumb`), as a grasp planner
    // opens the hand before it closes it (GraspIt! `83a6d4c`,
    // `src/DBase/graspit_db_planner.cpp`, `testGraspDynamic`): a pinch taken
    // from above a flat part, its palm down, rests the thumb below the
    // fingers' pads.
    const line: IAutoMovieVector3 | undefined =
      kind === "power"
        ? barLine(
            moved,
            AutoMovieEngineVector3.add(
              rest.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(
                rest.worldRotation,
                HumanHand.offset(body, side, "palm", "flat").point,
              ),
            ),
          )
        : undefined;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...(line === undefined ? from : wrapped(body, side, rest, line, from)),
    };
    function read(pose: IAutoMoviePose): void {
      for (const j of pose.joints)
        joints[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    }
    // Each digit curls in closing order against the object and every digit
    // already closed, its phalanges at the body's own radii, so no finger
    // folds through a neighbour (a ring finger through the middle finger's
    // base, a tucked finger through a closed one).
    const gaps: Partial<Record<IAutoMovieMotionHumanGrip.Digit, number>> = {};
    digits.forEach(
      (digit: IAutoMovieMotionHumanGrip.Digit, i: number): void => {
        const curled: IAutoMovieCurlChainUntilContact.IChain = chains[i]!;
        const index: number = WRAPPING.indexOf(digit);
        const previous: IAutoMovieCurlChainUntilContact.IChain | undefined =
          index > 0 && digits[i - 1] === WRAPPING[index - 1]
            ? chains[i - 1]
            : undefined;
        const overlap:
          | IAutoMovieCurlChainUntilContact.IRestOverlap
          | undefined =
          previous === undefined
            ? undefined
            : humanGripRestOverlap(neutral, curled, previous);
        const placed: IAutoMovieCurlChainUntilContact.ICollider[] = phalanges(
          body,
          joints,
          digits
            .slice(0, i)
            .flatMap(
              (d: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
                bones(side, d),
            ),
          previous?.bones[0],
          overlap,
        );
        let result: IAutoMovieCurlChainUntilContact.IResult = curl(
          joints,
          curled,
          placed,
        );
        if (digit === "Thumb" && result.chains[0]!.gap < 0)
          result = curl(clearThumb(body, side, joints), curled, placed);
        if (
          kind === "hook" &&
          overlap !== undefined &&
          result.chains[0]!.gap < 0
        )
          result = spreadHook(body, joints, overlap.bone, result, (start) =>
            curl(start, curled, placed),
          );
        read(result.pose);
        if (i < closing.length) gaps[digit] = result.chains[0]!.gap;
      },
    );
    return { joints, gaps };
  }

  /*
   * Prepare a hand's clearance from an object: the least signed distance from
   * the phalanges of all five digits, posed by their angles at the body's own
   * capsule radii, to the object's colliders, with the hand at a world frame.
   * The colliders are carried into the rest hand's frame as `close` carries
   * them, so one rest-frame placement of the digits serves every wrist; a
   * grasp planner checks its hand for collision this way before each approach
   * step (GraspIt! `83a6d4c`, `src/robot.cpp`, `Hand::approachToContact`).
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: The least gap, metres, negative inside, for the digit angles, the
   * wrist and the colliders in the world; a query given `stop` returns the
   * first gap below it instead, as soon as one is found. A query given
   * `pressed` lets those phalanges sink `by` metres deeper than the rest: each
   * of their gaps counts `by` more (a pinch's pads bearing on the support
   * under the item, `PAD`).
   */
  export function prepareClearance(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    joints: IAutoMovieMotionHumanPosture["joints"],
    hand: IAutoMovieMotionHumanHand.IWrist,
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    stop?: number,
    pressed?: IPressed,
  ) => number {
    const names: AutoMovieHumanoidBone[] = CLOSING.power.flatMap(
      (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
        bones(side, digit),
    );
    const rest: IAutoMovieResolvedBone = poseBones(
      body,
      { skeleton: body.skeleton.id, root: null, joints: [] },
      undefined,
      new Set<AutoMovieHumanoidBone>([`${side}Hand`]),
    ).get(`${side}Hand`)!;
    return (joints, hand, colliders, stop = -Infinity, pressed?): number => {
      const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        rest.worldRotation,
        AutoMovieEngineQuaternion.inverse(hand.rotation),
      );
      const moved: IAutoMovieRigidTransform[] = colliders.map(
        (c: IAutoMovieCurlChainUntilContact.ICollider) => ({
          position: AutoMovieEngineVector3.add(
            rest.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              carry,
              AutoMovieEngineVector3.subtract(c.frame.position, hand.point),
            ),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(carry, c.frame.rotation),
          ),
        }),
      );
      let least: number = Infinity;
      const groups: [readonly AutoMovieHumanoidBone[], number][] =
        pressed === undefined
          ? [[names, 0]]
          : [
              [
                names.filter(
                  (name: AutoMovieHumanoidBone): boolean =>
                    !pressed.bones.has(name),
                ),
                0,
              ],
              [
                names.filter((name: AutoMovieHumanoidBone): boolean =>
                  pressed.bones.has(name),
                ),
                pressed.by,
              ],
            ];
      for (const [group, by] of groups)
        for (const phalanx of phalanges(body, joints, group))
          for (let i: number = 0; i < colliders.length; ++i) {
            least = Math.min(
              least,
              by +
                AutoMovieEnginePhysics.physicalShapePairDistance(
                  phalanx.frame,
                  phalanx.shape,
                  moved[i]!,
                  colliders[i]!.shape,
                ),
            );
            if (least < stop) return least;
          }
      return least;
    };
  }

  /*
   * Phalanges a clearance lets sink deeper than the rest: their bones and how
   * much deeper, metres.
   */
  export interface IPressed {
    bones: ReadonlySet<AutoMovieHumanoidBone>;
    by: number;
  }

  /*
   * How far a fingertip's pulp yields where its pad bears on a rigid surface,
   * metres: 1.83 mm, the index pulp's displacement at 1 N pressed by a flat
   * plate at 0 deg, tapping at 0.5 Hz (Serina, Mote and Rempel 1997, J.
   * Biomech. 30(10):1035, as Cabibihan et al. 2009, "Towards humanlike social
   * touch for sociable robotics and prosthetics", arXiv:0909.3559, Table 2,
   * tabulate it; 2.91 mm at 4 N). The pulp is compliant below 1 N and
   * stiffens fast past it, and a pinch lifting a small item bears well under
   * it, so a pad pressing its support sinks this far at most.
   */
  export const PAD: number = 0.00183;

  /*
   * A hand's current digit angles in a pose.
   * Parameter pose: The pose.
   * Parameter side: The hand.
   * Returns: Clinical degrees of every digit bone the pose sets.
   */
  export function fingers(
    pose: IAutoMoviePose,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPosture["joints"] {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    const digits: Set<string> = new Set(
      (["Index", "Middle", "Ring", "Little", "Thumb"] as const).flatMap(
        (d: IAutoMovieMotionHumanGrip.Digit): string[] => bones(side, d),
      ),
    );
    for (const j of pose.joints)
      if (digits.has(j.bone))
        out[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    return out;
  }

  /*
   * The grip aperture of a hand shape: the distance between the thumb's and the
   * index finger's tips, Jeannerod's measure of hand opening.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter joints: The digit angles.
   * Returns: Metres.
   */
  export function aperture(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): number {
    return prepareAperture(body, side)(joints);
  }

  /*
   * Prepare the thumb and index geometry for one synchronous aperture search.
   * Parameter body: The body and its digit capsules, unchanged through the search.
   * Parameter side: The hand whose shapes are searched.
   * Returns: A reader of the thumb-index tip distance, metres, of a clinical
   * hand shape.
   */
  export function prepareAperture(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (joints: IAutoMovieMotionHumanPosture["joints"]) => number {
    const thumb: IAutoMovieCurlChainUntilContact.IChain = chain(
      body,
      side,
      "Thumb",
    );
    const index: IAutoMovieCurlChainUntilContact.IChain = chain(
      body,
      side,
      "Index",
    );
    const requested: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>([
        `${side}ThumbDistal`,
        `${side}IndexDistal`,
      ]);
    const resolution: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution();
    const readTips: IAutoMovieSkeletonPoseResolution.ITupleReader =
      body.poseResolution.prepareTuples(requested);
    function tip(
      resolved: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
      digit: PrepareApertureTipDigit,
    ): IAutoMovieVector3 {
      const prepared: IAutoMovieCurlChainUntilContact.IChain =
        digit === "Thumb" ? thumb : index;
      const distal: IAutoMovieResolvedBone = resolved.get(prepared.bones[2]!)!;
      return AutoMovieEngineVector3.add(
        distal.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          distal.worldRotation,
          prepared.tip,
        ),
      );
    }
    return (joints: IAutoMovieMotionHumanPosture["joints"]): number => {
      const skeleton: string = body.skeleton.id;
      const staged: ReturnType<typeof readTips> = readTips(joints);
      const resolved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        staged({ skeleton, root: null }, resolution());
      return AutoMovieEngineVector3.distance(
        tip(resolved, "Thumb"),
        tip(resolved, "Index"),
      );
    };
  }
}

/*
 * The stops beyond each thin slab's far face that the closing digits curl
 * against (`HumanGrip.close`). A digit wrapping the side of a box thinner than
 * its own phalanx lies with that phalanx's capsule straddling the box's
 * mid-plane, so the capsule reaches past the face away from the palm by its
 * radius less half the thickness (a phone's case and the screen beyond it).
 * The digits of a hand holding a slab against its palm (`PALMED`) stay on its
 * back and sides, behind the far face: a region beyond that face stops every
 * phalanx where its capsule first meets the face's plane. The far face is the
 * one farther from the wrist. The region is a hand's length thick and reaches
 * a hand's length past the slab's other faces, since no digit reaches farther
 * from the wrist.
 * A slab is a plate: thin across one axis alone. A box no broader than a
 * phalanx across a second axis too (a die, a stick) has no back for the digits
 * to stay on; they pinch or wrap it across its sides, so it gets no stop.
 * Parameter colliders: The object's colliders in the rest hand's frame.
 * Parameter wrist: The rest hand's wrist joint, same frame.
 * Parameter radius: The thickest closing phalanx's radius, metres.
 * Parameter hand: The hand's length, metres.
 * Returns: One stop per box thinner than the phalanx's diameter across exactly
 * one axis.
 */
function farFaces(
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  wrist: IAutoMovieVector3,
  radius: number,
  hand: number,
): IAutoMovieCurlChainUntilContact.ICollider[] {
  return colliders.flatMap(
    (
      collider: IAutoMovieCurlChainUntilContact.ICollider,
    ): IAutoMovieCurlChainUntilContact.ICollider[] => {
      const shape: IAutoMoviePhysicalShape = collider.shape;
      if (shape.kind !== "box") return [];
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        collider.frame.rotation,
        shape.transform.rotation,
      );
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        collider.frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          collider.frame.rotation,
          shape.transform.position,
        ),
      );
      // The box's thinnest axis, in its own frame.
      const half: IAutoMovieVector3 = shape.halfExtents;
      const thin: FarFacesAxis =
        half.x <= half.y && half.x <= half.z
          ? "x"
          : half.y <= half.z
            ? "y"
            : "z";
      const across: number = (["x", "y", "z"] as const).filter(
        (axis: FarFacesAxis): boolean => half[axis] < radius,
      ).length;
      if (across !== 1) return [];
      const unit: IAutoMovieVector3 = {
        x: thin === "x" ? 1 : 0,
        y: thin === "y" ? 1 : 0,
        z: thin === "z" ? 1 : 0,
      };
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        unit,
      );
      const far: number =
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(centre, wrist),
          axis,
        ) >= 0
          ? 1
          : -1;
      return [
        {
          shape: {
            ...shape,
            id: `${shape.id}:far`,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            halfExtents: {
              x: thin === "x" ? hand / 2 : half.x + hand,
              y: thin === "y" ? hand / 2 : half.y + hand,
              z: thin === "z" ? hand / 2 : half.z + hand,
            },
          },
          frame: {
            position: AutoMovieEngineVector3.add(
              centre,
              AutoMovieEngineVector3.scale(axis, far * (half[thin] + hand / 2)),
            ),
            rotation,
          },
        },
      ];
    },
  );
}

/*
 * The line of the bar a power grip wraps: of the object's capsule colliders,
 * the one whose core passes nearest the palm, when the palm lies within the
 * bar's diameter of that core. A grasp lays the palm on the near surface of
 * the part it wraps (`HumanGraspHand`), so that is the bar the closing fist is
 * around (a carton's side rail among its box and its other handles). Its core
 * axis, unit, in the frame the colliders are given in; none where no bar is
 * gripped, and the fingers close as they rest.
 * Parameter colliders: The object's colliders, in the rest hand's frame.
 * Parameter socket: The rest hand's flat palm point, same frame.
 * Returns: The line, or none.
 */
/*
 * The named phalanges as colliders on the rest hand under a hand's angles:
 * each bone's own capsules from the body's profile, at the bone's resolved
 * frame.
 */
function phalanges(
  body: IAutoMovieMotionHumanBody,
  joints: IAutoMovieMotionHumanPosture["joints"],
  names: readonly AutoMovieHumanoidBone[],
  neighbour?: AutoMovieHumanoidBone,
  overlap?: IAutoMovieCurlChainUntilContact.IRestOverlap,
): IAutoMovieCurlChainUntilContact.ICollider[] {
  const resolved: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(
      body,
      {
        skeleton: body.skeleton.id,
        root: null,
        joints: (Object.keys(joints) as AutoMovieHumanoidBone[]).map(
          (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
            const [flexion, abduction, twist] = joints[bone]!;
            return { bone, flexion, abduction, twist };
          },
        ),
      },
      undefined,
      new Set<AutoMovieHumanoidBone>(names),
    );
  const out: IAutoMovieCurlChainUntilContact.ICollider[] = [];
  for (const name of names) {
    const placed: IAutoMovieResolvedBone | undefined = resolved.get(name);
    const segment: IAutoMoviePhysicalSegment | undefined =
      body.profile.segments.find(
        (s: IAutoMoviePhysicalSegment): boolean => s.bone === name,
      );
    if (placed === undefined || segment === undefined) continue;
    for (const shape of segment.shapes)
      if (shape.kind === "capsule")
        out.push({
          shape,
          frame: {
            position: placed.worldPosition,
            rotation: placed.worldRotation,
          },
          ...(name === neighbour &&
          overlap !== undefined &&
          shape === segment.shapes.find((shape) => shape.kind === "capsule")
            ? { restOverlap: overlap }
            : {}),
        });
  }
  return out;
}

/* A hook starts with the least change in knuckle abduction that permits
 * closure against the same contacts. Its trial spacing matches the curl's
 * one-degree flexion scan, including both ROM endpoints.
 */
function spreadHook(
  body: IAutoMovieMotionHumanBody,
  joints: IAutoMovieMotionHumanPosture["joints"],
  bone: AutoMovieHumanoidBone,
  original: IAutoMovieCurlChainUntilContact.IResult,
  curl: (
    start: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieCurlChainUntilContact.IResult,
): IAutoMovieCurlChainUntilContact.IResult {
  const range =
    AutoMovieEngineKinematics.getConstraint(
      bone,
      body.bones.get(bone)?.constraint ?? null,
    )?.abduction ?? null;
  if (range === null) return original;
  const [flexion, abduction, twist] = joints[bone] ?? [0, 0, 0];
  for (let step: number = 1; ; ++step) {
    const above: number = Math.min(range.max, abduction + step);
    const below: number = Math.max(range.min, abduction - step);
    for (const trial of [above, below]) {
      if (trial === abduction || Math.abs(trial - abduction) <= step - 1)
        continue;
      const result: IAutoMovieCurlChainUntilContact.IResult = curl({
        ...joints,
        [bone]: [flexion, trial, twist],
      });
      if (result.chains[0]!.gap >= 0) return result;
    }
    if (above === range.max && below === range.min) return original;
  }
}

function barLine(
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  socket: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  let nearest: number = Infinity;
  let line: IAutoMovieVector3 | undefined;
  for (const { shape, frame } of colliders) {
    if (shape.kind !== "capsule") continue;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      shape.transform.rotation,
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      { x: 0, y: 1, z: 0 },
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        shape.transform.position,
      ),
    );
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      socket,
      centre,
    );
    const along: number = Math.max(
      -shape.halfLength,
      Math.min(shape.halfLength, AutoMovieEngineVector3.dot(offset, axis)),
    );
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.addScaled(offset, axis, -along),
    );
    if (distance <= 2 * shape.radius && distance < nearest) {
      nearest = distance;
      line = axis;
    }
  }
  return line;
}

/*
 * The start a power grip closes from on a bar: each finger's knuckle abducted
 * so the finger flexes in the plane square to the bar's line across the palm,
 * as the fingers of a hand wrapping a handle laid diagonally across its palm
 * deviate toward the little finger's side to wrap it (Napier 1956, J Bone
 * Joint Surg 38-B:902). The abduction is the signed turn, about the palm's
 * normal, from the finger's direction at the start to the bar's
 * perpendicular nearest it, the turn's sense on the knuckle read from one
 * degree of abduction, within the knuckle's range.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter rest: The rest hand bone, whose frame the line is given in.
 * Parameter line: The bar's line, unit, in the rest hand's frame.
 * Parameter from: The digit angles the closure would start from.
 * Returns: Those angles with each finger's knuckle abducted.
 */
function wrapped(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rest: IAutoMovieResolvedBone,
  line: IAutoMovieVector3,
  from: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      rest.worldRotation,
      HumanHand.offset(body, side, "grip", "flat").normal,
    ),
  );
  function onPalm(direction: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        direction,
        normal,
        -AutoMovieEngineVector3.dot(direction, normal),
      ),
    );
  }
  const square: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(normal, onPalm(line)),
  );
  // The signed angle from one palm direction to another about the normal.
  function turn(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return (
      (Math.atan2(
        AutoMovieEngineVector3.dot(normal, AutoMovieEngineVector3.cross(a, b)),
        AutoMovieEngineVector3.dot(a, b),
      ) *
        180) /
      Math.PI
    );
  }
  const out: IAutoMovieMotionHumanPosture["joints"] = { ...from };
  for (const digit of WRAPPING) {
    const [proximal, intermediate]: AutoMovieHumanoidBone[] = HumanGrip.bones(
      side,
      digit,
    );
    const at: readonly [number, number, number] = out[proximal!] ?? [0, 0, 0];
    function direction(abduction: number): IAutoMovieVector3 {
      const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        poseBones(
          body,
          {
            skeleton: body.skeleton.id,
            root: null,
            joints: [
              {
                bone: proximal!,
                flexion: at[0],
                abduction,
                twist: at[2],
              },
            ],
          },
          undefined,
          new Set<AutoMovieHumanoidBone>([proximal!, intermediate!]),
        );
      return onPalm(
        AutoMovieEngineVector3.subtract(
          bones.get(intermediate!)!.worldPosition,
          bones.get(proximal!)!.worldPosition,
        ),
      );
    }
    const finger: IAutoMovieVector3 = direction(at[1]);
    const toward: IAutoMovieVector3 =
      AutoMovieEngineVector3.dot(finger, square) >= 0
        ? square
        : AutoMovieEngineVector3.scale(square, -1);
    // One degree of abduction turns the finger this sense about the normal.
    const sense: number = Math.sign(turn(finger, direction(at[1] + 1))) || 1;
    const range: { min: number; max: number } | null | undefined =
      AutoMovieEngineKinematics.getConstraint(
        proximal!,
        body.bones.get(proximal!)?.constraint ?? null,
      )?.abduction;
    const asked: number = at[1] + sense * turn(finger, toward);
    out[proximal!] = [
      at[0],
      range === null || range === undefined
        ? asked
        : Math.min(range.max, Math.max(range.min, asked)),
      at[2],
    ];
  }
  return out;
}

/*
 * A closure's start with the thumb's base opened: its carpometacarpal joint
 * at the end of its range that carries the thumb back from the palm
 * (retroposition, the low end of its flexion), so a thumb whose start lies
 * inside the object begins clear of it and closes over the fingers.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter from: The digit angles the closure would start from.
 * Returns: Those angles with the thumb's base opened.
 */
function clearThumb(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  const base: AutoMovieHumanoidBone = HumanGrip.bones(side, "Thumb")[0]!;
  const at: readonly [number, number, number] = from[base] ?? [0, 0, 0];
  const flexion: { min: number; max: number } | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      base,
      body.bones.get(base)?.constraint ?? null,
    )?.flexion;
  return {
    ...from,
    [base]: [flexion?.min ?? at[0], at[1], at[2]],
  };
}

/*
 * The grip kinds that hold an object against the palm (each hand of a
 * two-hand hold grips as a power grip), whose digits stay behind a slab's
 * far face (`farFaces`).
 */
const PALMED: ReadonlySet<AutoMovieGripKind> = new Set<AutoMovieGripKind>([
  "power",
  "two-hand",
]);

/*
 * The fingers a power grip wraps a bar with, whose knuckles `wrapped` turns.
 */
const WRAPPING: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/*
 * The alternatives of `FarFacesAxis`'s site: a box's own axis.
 */
type FarFacesAxis = "x" | "y" | "z";

/*
 * The alternatives of `PrepareApertureTipDigit`'s site.
 */
type PrepareApertureTipDigit = "Thumb" | "Index";

/*
 * The record of `IChainDistal`'s site.
 */
type IChainDistal = { kind: "capsule" };

/*
 * The record of `IChainCapsule`'s site.
 */
type IChainCapsule = { kind: "capsule" };
