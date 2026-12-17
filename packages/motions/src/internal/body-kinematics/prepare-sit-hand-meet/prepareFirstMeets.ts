import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  HUMAN_ARM_TRAJECTORY_STEP,
} from "../../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import {
  prepareOwn as autoMovieMotionHumanAuditTangleMarginPrepareOwn,
} from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareOwn";
import {
  prepareMotionHumanAuditDepths,
} from "../../collider-audit/prepareMotionHumanAuditDepths";
import {
  prepareHumanColliderPlacement,
} from "../../collider-placement/prepareHumanColliderPlacement";
import type {
  IProps as ISitHandMeetProps,
} from "../../seated-placement/sit-hand-meet/IProps";
import type {
  Posture as SitHandMeetPosture,
} from "../../seated-placement/sit-hand-meet/Posture";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../HUMAN_ARM_TRAJECTORY_DEPTH";
import type {
  Target as AutoMovieMotionHumanAuditTangleModelTarget,
} from "../auto-movie-motion-human-audit-tangle-model/Target";
import {
  group as autoMovieMotionHumanAuditTangleModelGroup,
} from "../auto-movie-motion-human-audit-tangle-model/group";
import { humanJointTriple } from "../humanJointTriple";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import type { IHand } from "./IHand";
import type { IRead } from "./IRead";

/**
 * Prepare the read of the original grid once, checking each hand until its
 * first meeting: the hand and thigh colliders of each side and the entry
 * angles that hold its arm are the preparation's.
 */
export function prepareFirstMeets(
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
        if (autoMovieMotionHumanAuditTangleModelGroup(part.bone) === hand)
          hands.push(i);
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
        arms[joint.bone] = humanJointTriple(joint);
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
