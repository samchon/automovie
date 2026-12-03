import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { prepareHumanGripBones } from "../../compose/internal/prepareHumanGripBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * A one-handed handling plan performed over a carrier: the hand's work of a
 * standing plan (a put down, a holstering, a sheathing) carried onto the body
 * the carrier keeps. The standing plan is planned as it is, on the entry's
 * body; over the carrier the action keeps the carrier's posture, claims only
 * the working arm and hand, drops the feet's plants, and writes the standing
 * plan's arm goal and fingers over it, the goal carried into the frame of the
 * bone the target rides on this body (a holster on the hips) at the entry, so
 * the hand follows the target as the body moves; a target in the world keeps
 * the world goal.
 */
export namespace HumanCarriedHand {
  /*
   * The standing plan carried over the carrier.
   * Parameter plan: The standing plan.
   * Parameter context: The action's context, its carrier present.
   * Parameter side: The working hand.
   * Parameter frame: The bone the target rides on this body; none for a target in
   * the world.
   * Returns: The plan over the carrier.
   */
  export function over(
    plan: IAutoMovieMotionHumanActionPlan,
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
    frame: AutoMovieHumanoidBone | undefined,
  ): IAutoMovieMotionHumanActionPlan {
    const limb: AutoMovieHumanLimb = `${side}Arm`;
    const at: IAutoMovieResolvedBone | undefined =
      frame === undefined
        ? undefined
        : preparePoseBones(context.body, [frame])(context.entry.pose)[
            AutoMovieEngineBoneIndex[frame]
          ];
    const inverse: IAutoMovieQuaternion =
      at === undefined
        ? AutoMovieEngineQuaternion.identity()
        : AutoMovieEngineQuaternion.inverse(at.worldRotation);
    function local(p: IAutoMovieVector3): IAutoMovieVector3 {
      return at === undefined
        ? p
        : AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(p, at.worldPosition),
          );
    }
    const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
      context,
      plan.end,
    );
    // The hand's finger bones: no bone twice, as `humanGripBones` names a
    // digit's three bones by that digit's own name.
    const bonesOf: ReturnType<typeof prepareHumanGripBones> =
      prepareHumanGripBones(side);
    const fingers: AutoMovieHumanoidBone[] = (
      ["Thumb", "Index", "Middle", "Ring", "Little"] as const
    ).flatMap((digit): AutoMovieHumanoidBone[] => bonesOf(digit));
    function prepareRead(
      standingAt: IAutoMovieMotionHumanActionPlan.Read,
      carriedAt: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation) => {
        const standing: IAutoMovieMotionHumanPosture = standingAt(t);
        const carried: IAutoMovieMotionHumanPosture =
          carriedAt(t, projection, evaluation);
        const goal: IAutoMovieHumanLimbGoal | undefined =
          side === "left" ? standing.limbs.leftArm : standing.limbs.rightArm;
        const digits: IAutoMovieMotionHumanPosture["joints"] = {};
        for (const bone of fingers) {
          const angles: readonly [number, number, number] | undefined =
            standing.joints[bone];
          if (angles !== undefined) digits[bone] = angles;
        }
        const carriedGoal: IAutoMovieHumanLimbGoal | undefined =
          goal === undefined
            ? undefined
            : at === undefined || goal.on !== undefined
              ? goal
              : {
                  ...goal,
                  point: local(goal.point),
                  bend: local(goal.bend),
                  ...(goal.rotation === undefined
                    ? {}
                    : {
                        rotation: AutoMovieEngineQuaternion.normalize(
                          AutoMovieEngineQuaternion.multiply(
                            inverse,
                            goal.rotation,
                          ),
                        ),
                      }),
                  on: frame,
                };
        return {
          ...carried,
          joints: { ...carried.joints, ...digits },
          limbs:
            carriedGoal === undefined
              ? { ...carried.limbs }
              : side === "left"
                ? { ...carried.limbs, leftArm: carriedGoal }
                : { ...carried.limbs, rightArm: carriedGoal },
        };
      };
    }
    function wrap(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan {
      const { prepare: _prepare, ...prepared } = source;
      return {
        ...prepared,
        contacts: [
          ...base.contacts,
          ...source.contacts.filter(
            (c: IAutoMovieMotionHumanContactWindow): boolean =>
              c.part !== "leftFoot" && c.part !== "rightFoot",
          ),
        ],
        channels: [limb, `${side}Hand`],
        posture: prepareRead(source.posture, base.posture),
        preparePosture: (channels) =>
          prepareRead(source.posture, base.preparePosture?.(channels) ?? base.posture),
      };
    }
    return {
      ...wrap(plan),
      ...(plan.prepare === undefined
        ? {}
        : { prepare: () => wrap(plan.prepare!()) }),
    };
  }

  /*
   * The bone of this performer a target prop rides: worn on it, or mounted on a
   * prop worn on it; none for a prop in the world.
   * Parameter context: The action's context.
   * Parameter subject: The target prop.
   * Returns: The bone, or none.
   */
  export function riding(
    context: IAutoMovieMotionHumanActionContext<object>,
    subject: string,
  ): AutoMovieHumanoidBone | undefined {
    const prop: IAutoMovieMotionHumanProp = context.prop(subject).prop;
    const worn: IAutoMovieMotionHumanProp["worn"] =
      prop.worn ??
      (prop.mounted === undefined
        ? undefined
        : context.prop(prop.mounted.prop).prop.worn);
    return worn !== undefined && worn.subject === context.subject
      ? worn.bone
      : undefined;
  }
}
