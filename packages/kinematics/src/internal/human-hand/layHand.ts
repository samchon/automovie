import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { attitudeTrace } from "../body-solve/attitudeTrace";
import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import { chooseGrip } from "../human-custody/chooseGrip";
import type { GripKey } from "../human-custody/GripKey";
import type { IFrameKey } from "../human-custody/IFrameKey";
import type { IGripArrangement } from "../human-custody/IGripArrangement";
import { prepareEasyHand } from "../human-custody/prepareEasyHand";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IRig } from "../performance/retainedRigs";

/**
 * Lay a surface of a hand on a contact, turned to where the arm is most at ease
 * among the ways that the contact leaves open.
 *
 * @param props.surface The surface in the frame of the hand bone.
 * @param props.keys The frames of the contact in the world. Without any, the first way is taken as it is.
 * @param props.arrangements How the surface may lie in the frame of the contact.
 * @returns The hand bone in the frame of the contact, and what is left open in the hand bone's.
 */
export function layHand(props: {
  readonly context: Pick<IGoalContext, "base">;
  readonly rig: IRig;
  readonly owner: Reader.ISubject;
  readonly side: AutoMovieHumanSide;
  readonly surface: Frame;
  readonly keys: readonly IFrameKey[];
  readonly arrangements: readonly IGripArrangement[];
}): { readonly hand: Frame; readonly free: readonly IBodyFreedom.IMotion[] } {
  const { context, rig, owner, side, surface, keys, arrangements } = props;
  const ease = rig.human && keys.length ? prepareEasyHand(rig, side) : null;
  const takes: GripKey[] = !ease ? [] : keys.flatMap(({ time, pose }, i): GripKey[] => {
    const actor: Reader.ISubject | undefined = i === 0 ? owner : context.base(owner.id, { filmSecond: time, side: "left" });
    const hand: Rotation | null | undefined = actor && ease(actor, pose.position);
    if (!hand) return [];
    const held: Rotation = Q.multiply(hand, surface.rotation);
    return [(rotation) => attitudeTrace(Q.multiply(pose.rotation, rotation), held)];
  });
  const handle: Frame = { position: V.create(0, 0, 0), rotation: Q.identity() };
  const { local, free } = chooseGrip({ handle, grip: surface, arrangements, takes, uses: [] });
  return { hand: Rigid.prepareParent(surface)(local), free };
}
