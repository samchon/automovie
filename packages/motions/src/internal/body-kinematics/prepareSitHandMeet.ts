import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { prepareMotionHumanAuditDepths } from "../collider-audit/prepareMotionHumanAuditDepths";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "./HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import type { IProps as ISitHandMeetProps } from "../seated-placement/sit-hand-meet/IProps";
import type { Posture as SitHandMeetPosture } from "../seated-placement/sit-hand-meet/Posture";
import { group as autoMovieMotionHumanAuditTangleModelGroup } from "./auto-movie-motion-human-audit-tangle-model/group";
import { prepareOwn as autoMovieMotionHumanAuditTangleMarginPrepareOwn } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareOwn";
import type { Target as AutoMovieMotionHumanAuditTangleModelTarget } from "./auto-movie-motion-human-audit-tangle-model/Target";

/** Prepare the first instant of a sit's lowering at which a hanging hand meets its thigh. */
/**
 * Prepare the first instant of a sit's lowering at which a hanging hand meets
 * its rising thigh: the body lowered as the sit lowers it, the arm held as the
 * action was entered (the arm a hand hangs by until its reach), and the tangle
 * audit's own reading of the hand-and-digit segments against the thigh's
 * (`AutoMovieMotionHumanAuditTangleMargin.own`, both ways): the hand meets the
 * thigh where a probe of either first lies deeper in the other than its
 * reference depth by more than the admission allows (`HumanAuditModel
 * .ALLOWANCE`, the depth the planner's pairs and the audit admit), so a hand
 * that rests against its thigh as the body stands is not met by it. A seated
 * person's hands land on the thighs as the thighs come up under them, so a sit
 * opens a hand's rest there rather than hanging it inside the thigh. Read at
 * the plan's frame grid (`HUMAN_ARM_TRAJECTORY_STEP`), the resolution
 * every trajectory of the plan is read at, from the plan's start, and at the last
 * second asked.
 * Parameter props: The body, the entry, the side and the last second.
 * Returns: The reader of the sit's lowering, which gives the first such second
 * at which the hand meets the thigh; none where it does not by the last second.
 */
export function prepareSitHandMeet(
  props: ISitHandMeetProps,
): (posture: SitHandMeetPosture) => number | undefined;

/**
 * Prepare the read of the unbraced hands' first meetings during a sit's
 * lower-body trajectory. The world foot goals place the thighs below the hips.
 * Each entry arm is a separate branch below the chest, so both hands observe
 * the same thighs and each sees its own entry angles when resolved in one pose.
 * Neither an arm nor a digit goal belongs to this lowering.
 * Parameter props: The sit's body, entry, unbraced sides and last second.
 * Returns: The reader of the sit's lowering, which gives the first meeting
 * second for each hand that meets its thigh.
 */
export function prepareSitHandMeet(
  props: ILowering,
): (posture: SitHandMeetPosture) => Partial<Record<AutoMovieHumanSide, number>>;

export function prepareSitHandMeet(
  props: ISitHandMeetProps | ILowering,
):
  | ((posture: SitHandMeetPosture) => number | undefined)
  | ((
      posture: SitHandMeetPosture,
    ) => Partial<Record<AutoMovieHumanSide, number>>) {
  if (props.side !== undefined) {
    const side: AutoMovieHumanSide = props.side;
    const meets: ReturnType<typeof prepareFirstMeets> = prepareFirstMeets(
      props,
      [side],
    );
    return (posture: SitHandMeetPosture): number | undefined =>
      meets(
        (t: number): IAutoMovieMotionHumanPosture => {
          const placed: IAutoMovieMotionHumanPosture = posture(t);
          const { leftArm, rightArm, ...legs } = placed.limbs;
          // Both arm goals are read apart, the side's own dropped.
          const kept: IAutoMovieMotionHumanPosture["limbs"] =
            side === "left"
              ? rightArm === undefined
                ? legs
                : { ...legs, rightArm }
              : leftArm === undefined
                ? legs
                : { ...legs, leftArm };
          return { ...placed, limbs: kept };
        },
      )[side];
  }
  const meets: ReturnType<typeof prepareFirstMeets> = prepareFirstMeets(
    props,
    props.sides,
  );
  return (posture: SitHandMeetPosture) =>
    meets((t: number): IAutoMovieMotionHumanPosture => {
      const { root, yaw, pitch, roll, joints, rotation, limbs } = posture(t);
      return {
        root,
        yaw,
        pitch,
        roll,
        joints,
        ...(rotation === undefined ? {} : { rotation }),
        limbs: {
          ...(limbs.leftLeg === undefined ? {} : { leftLeg: limbs.leftLeg }),
          ...(limbs.rightLeg === undefined ? {} : { rightLeg: limbs.rightLeg }),
        },
      };
    });
}

/**
 * Prepare the read of the original grid once, checking each hand until its
 * first meeting: the hand and thigh colliders of each side and the entry
 * angles that hold its arm are the preparation's.
 */
function prepareFirstMeets(
  props: Omit<ISitHandMeetProps, "side">,
  sides: Iterable<AutoMovieHumanSide>,
): (posture: SitHandMeetPosture) => Partial<Record<AutoMovieHumanSide, number>> {
  const { body, entry, end }: Omit<ISitHandMeetProps, "side"> = props;
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const arms: IAutoMovieMotionHumanPosture["joints"] = {};
  const pairs: IHand[] = [];
  for (const side of sides) {
    const hand: string = `${side}Hand`;
    const hands: number[] = [];
    let thigh: number = -1;
    model.parts.forEach(
      (part: IAutoMovieMotionHumanAuditTangleModel.IPart, i: number): void => {
        if (autoMovieMotionHumanAuditTangleModelGroup(part.bone) === hand) hands.push(i);
        if (part.bone === `${side}UpperLeg`) thigh = i;
      },
    );
    if (hands.length === 0 || thigh < 0) continue;
    pairs.push({
      side,
      hands,
      thigh,
      inThigh: prepareMotionHumanAuditDepths(model.parts[thigh]!.shapes),
      reads: hands.map(
        (hand: number): IRead => ({
          hand,
          own: autoMovieMotionHumanAuditTangleMarginPrepareOwn(
            model,
            hand,
            thigh,
          ),
          back: autoMovieMotionHumanAuditTangleMarginPrepareOwn(
            model,
            thigh,
            hand,
          ),
          inHand: prepareMotionHumanAuditDepths(model.parts[hand]!.shapes),
        }),
      ),
    });

    // Hold the shoulder, arm, hand and digits at the entry angles.
    for (const joint of entry.joints)
      if (
        joint.bone.startsWith(side) &&
        (autoMovieMotionHumanAuditTangleModelGroup(joint.bone) === hand ||
          joint.bone === `${side}Shoulder` ||
          joint.bone === `${side}UpperArm` ||
          joint.bone === `${side}LowerArm`)
      )
        arms[joint.bone] = angles(joint);
  }
  const step: number = HUMAN_ARM_TRAJECTORY_STEP;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const readBones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (
    posture: SitHandMeetPosture,
  ): Partial<Record<AutoMovieHumanSide, number>> => {
    // The pairs whose hand meets its thigh at a second, and those that do not.
    function read(
      pending: readonly IHand[],
      t: number,
    ): readonly [IHand[], IHand[]] {
      const placed: IAutoMovieMotionHumanPosture = posture(t);
      const pose: IAutoMoviePose = resolve({
        ...placed,
        joints: { ...placed.joints, ...arms },
      }).pose;
      const bones: IAutoMovieResolvedBones = readBones(pose);
      const colliders: IAutoMovieMotionHumanColliders.IPlaced[] = place(bones);
      const met: IHand[] = [];
      const rest: IHand[] = [];
      for (const pair of pending) {
        const thigh: IAutoMovieMotionHumanColliders.IPlaced =
          colliders[pair.thigh]!;
        const inThigh: AutoMovieMotionHumanAuditTangleModelTarget =
          pair.inThigh(thigh);
        if (
          pair.reads.some(
            ({ hand, own, back, inHand }: IRead): boolean =>
              own(colliders[hand]!, inThigh).excess >
                HUMAN_ARM_TRAJECTORY_DEPTH ||
              back(thigh, inHand(colliders[hand]!)).excess >
                HUMAN_ARM_TRAJECTORY_DEPTH,
          )
        )
          met.push(pair);
        else rest.push(pair);
      }
      return [met, rest];
    }

    // Every grid instant before the last second, then the last second itself.
    const meets: Partial<Record<AutoMovieHumanSide, number>> = {};
    let pending: readonly IHand[] = pairs;
    for (let k: number = 0; pending.length > 0 && k * step < end; ++k) {
      const [met, rest]: readonly [IHand[], IHand[]] = read(pending, k * step);
      for (const { side } of met) meets[side] = k * step;
      pending = rest;
    }
    if (pending.length > 0) {
      const [met]: readonly [IHand[], IHand[]] = read(pending, end);
      for (const { side } of met) meets[side] = end;
    }
    return meets;
  };
}

/**
 * A joint record's clinical angles, an unset angle as zero.
 */
function angles(joint: IAutoMovieJointPose): readonly [number, number, number] {
  return [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
}

/**
 * The lower-body trajectory admits a set of independent unbraced hands.
 */
interface ILowering extends Omit<ISitHandMeetProps, "side"> {
  /**
   * No single side is being read over an unrestricted posture.
   */
  side?: never;

  /**
   * The hands with no armrest, each read once.
   */
  sides: readonly AutoMovieHumanSide[];
}

/**
 * The original ordered collider indices for one hand and its own thigh.
 */
interface IHand {
  /**
   * The side the pair belongs to.
   */
  side: AutoMovieHumanSide;

  /**
   * The hand and digit collider part indices, in body order.
   */
  hands: readonly number[];

  /**
   * The upper leg collider part index.
   */
  thigh: number;

  /**
   * The depth reader of the thigh's shapes, at one placement of it.
   */
  inThigh: ReturnType<typeof prepareMotionHumanAuditDepths>;

  /**
   * The readings of each hand part against the thigh, in body order.
   */
  reads: readonly IRead[];
}

/**
 * One hand part's two readings against the thigh: its own probes in the
 * thigh and the thigh's probes in it.
 */
interface IRead {
  /**
   * The hand part's collider index.
   */
  hand: number;

  /**
   * The hand's probes in the thigh.
   */
  own: ReturnType<typeof autoMovieMotionHumanAuditTangleMarginPrepareOwn>;

  /**
   * The thigh's probes in the hand.
   */
  back: ReturnType<typeof autoMovieMotionHumanAuditTangleMarginPrepareOwn>;

  /**
   * The depth reader of the hand part's shapes, at one placement of it.
   */
  inHand: ReturnType<typeof prepareMotionHumanAuditDepths>;
}
