import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrutchSit,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import type { ICrutchSitKitKit } from "./crutchSitKit";
import { readCrutchContacts } from "./crutchSitPath";
import { preparePlace as humanHandPreparePlace } from "../../hand-placement/human-hand/preparePlace";

/**
 * Read the kit.
 *
 * @param context The crutch sit's context.
 * @returns The kit.
 * @throws When a crutch declares no grip or no tip.
 */
export function prepareCrutchSitKit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrutchSit>,
): ICrutchSitKitKit {
  const p: IAutoMovieMotionHumanCrutchSit = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const injured: AutoMovieHumanSide = p.injured ?? "left";
  // The injured leg's limb and its two joints, fixed by the side.
  const bones: IInjuredLeg =
    injured === "left"
      ? { limb: "leftLeg", upper: "leftUpperLeg", lower: "leftLowerLeg" }
      : { limb: "rightLeg", upper: "rightUpperLeg", lower: "rightLowerLeg" };
  function subject(side: AutoMovieHumanSide): string {
    return side === "left" ? p.left : p.right;
  }
  function affordances(
    side: AutoMovieHumanSide,
  ): readonly IAutoMovieAffordance[] {
    return context.prop(subject(side)).prop.affordances ?? [];
  }
  return {
    body,
    entry,
    injured,
    sound: injured === "left" ? "right" : "left",
    crutch: {
      left: readCrutchContacts(p.left, affordances("left")),
      right: readCrutchContacts(p.right, affordances("right")),
    },
    subject,
    affordances,
    start: (side: AutoMovieHumanSide): IAutoMovieRigidTransform =>
      context.prop(subject(side)).frame(context.offset),
    goal: (
      hand: AutoMovieHumanSide,
    ): ((
      held: IAutoMovieMotionHumanHeld.IHeld,
    ) => (frame: IAutoMovieRigidTransform) => IAutoMovieHumanLimbGoal) => {
      const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
        body,
        hand,
        0.2,
      )(entry);
      const place: ReturnType<typeof humanHandPreparePlace> =
        humanHandPreparePlace(body, hand, "grip");
      return (
        held: IAutoMovieMotionHumanHeld.IHeld,
      ): ((frame: IAutoMovieRigidTransform) => IAutoMovieHumanLimbGoal) => {
        const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
          held.frame.rotation,
        );
        return (frame: IAutoMovieRigidTransform): IAutoMovieHumanLimbGoal => {
          const rotation: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(frame.rotation, back),
            );
          const at: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              rotation,
              held.frame.position,
            ),
          );
          return { ...place(at, rotation), bend };
        };
      };
    },
    write: (
      posture: IAutoMovieMotionHumanPosture,
      arms: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>,
      leg: IAutoMovieHumanLimbReference,
    ): IAutoMovieMotionHumanPosture => {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
        leftArm: arms.left,
        rightArm: arms.right,
      };
      delete limbs[bones.limb];
      return {
        ...posture,
        limbs,
        joints: {
          ...posture.joints,
          [bones.upper]: [...leg.upper],
          [bones.lower]: [...leg.lower],
        },
      };
    },
    at: (plan: IAutoMovieMotionHumanActionPlan, name: string): number =>
      (plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)
        ?.time ?? plan.end),
  };
}

/**
 * The injured leg's limb and its upper and lower joints.
 */
interface IInjuredLeg {
  limb: "leftLeg" | "rightLeg";
  upper: "leftUpperLeg" | "rightUpperLeg";
  lower: "leftLowerLeg" | "rightLowerLeg";
}
