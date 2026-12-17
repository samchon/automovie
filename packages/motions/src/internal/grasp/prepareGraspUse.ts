import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareProjectHumanLimb } from "../arm-pose-planning/prepareProjectHumanLimb";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFreedomChoiceChosen } from "../contact-freedom/humanFreedomChoiceChosen";
import { humanFreedomChoiceTurns } from "../contact-freedom/humanFreedomChoiceTurns";
import { STRIKING_ROLL_LIMITS } from "../striking-held/STRIKING_ROLL_LIMITS";
import { readStrikingHeldFrame } from "../striking-held/readStrikingHeldFrame";
import type { IGraspUseRequest } from "./IGraspUseRequest";
import type { IPreparedGraspUseGeometry } from "./IPreparedGraspUseGeometry";
import type { IWornGraspUseGeometry } from "./IWornGraspUseGeometry";
import { prepareGraspDemandFrames } from "./prepareGraspDemandFrames";
import { prepareHumanHeldGrasped } from "./prepareHumanHeldGrasped";

/*
 * A grasp chosen for what the tool is taken up for, and not only for the reach:
 * the use names the tool's working point and how the tool's line, from its
 * handle to that point, lies to the forearm when it is presented.
 *
 * A handle can be wrapped from any side, and the side a hanging arm reaches
 * most easily leaves a blade or a barrel where the wrist cannot later aim it.
 * So a grasp taken for a use must also hold in one more key pose of the grasp's
 * choice (`HumanGrasp.reachable`): the tool presented ahead of the shoulder on
 * the line of its use.
 */
/**
 * The pose a tool is presented in for its use, as a key the grasp must also
 * hold: the grip at the place a law presents it (`place`), and the hand
 * turned so that the tool's line lies on the line the use names, in the plane
 * the body faces. For a search that tries many wrists against one use, what
 * no candidate wrist changes is read once, at the first candidate: the use's
 * contacts, lines and place, the hanging elbow and the entry resolved
 * without the presenting arm.
 * Parameter props: The action's context, the prop and its handle, the hand,
 * the use, and how far the closed hand at a wrist keeps out of the body's
 * other parts, metres, negative inside (every roll alike when absent).
 * Parameter geometry: The established material frame and body region of the use.
 * Returns: The key pose for the hand the arm shows for a candidate grasp.
 */
export function prepareGraspUse(
  props: IGraspUseRequest,
  geometry: IPreparedGraspUseGeometry | IWornGraspUseGeometry,
): (
  wrist: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieMotionHumanGrasp.IKey {
  if (geometry.type === "worn") return geometry.key;
  const {
    context,
    held,
    world,
    tip,
    site,
    turn,
    ahead,
    socket,
    roll: rollAt,
  }: IPreparedGraspUseGeometry = geometry;

  const affordances: readonly IAutoMovieAffordance[] =
    held.prop.affordances ?? [];
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const hand: number = AutoMovieCoreBoneIndex[`${props.side}Hand`];
  const limb: `${AutoMovieHumanSide}Arm` = `${props.side}Arm`;
  // A roll's elbow is left to the body (`HumanPosture.IGoal.elbow`): the
  // fit takes the place of least strain among those that turn the hand
  // best, in its own sweep, and the hanging arm's place is only where no
  // place is legal, as the least-strain place falls back to it.
  const hang: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    props.side,
  )(posture);
  // The entry resolved without the presenting arm, for every candidate (it
  // reads no wrist).
  const base: IAutoMoviePose = prepareResolveHumanPosture(context.body)({
    ...posture,
    limbs: ((): IAutoMovieMotionHumanPosture["limbs"] => {
      if (props.side === "left") {
        const { leftArm, ...without } = posture.limbs;
        return without;
      }
      const { rightArm, ...without } = posture.limbs;
      return without;
    })(),
  }).pose;
  const grasp: ReturnType<typeof prepareHumanHeldGrasped> =
    prepareHumanHeldGrasped(
      context.body,
      props.side,
      props.prop,
      world,
      affordances,
    );
  const fit: ReturnType<typeof prepareProjectHumanLimb> = prepareProjectHumanLimb(
    context.body,
    limb,
  );
  const placeHand: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    [`${props.side}Hand`],
  );
  // The hand's own order of rolls, and its refinement's first sense with it.
  const seeds: number[] = humanFreedomChoiceTurns(
    GRASP_USE_ROLL_STEP,
    props.side,
  );
  const demand: ReturnType<typeof prepareGraspDemandFrames> | undefined =
    props.use.line === "along"
      ? undefined
      : prepareGraspDemandFrames(context.body, props.side);
  const workingPoint: IAutoMovieVector3 | undefined = props.use.line === "along"
    ? AutoMovieCoreVector3.add(
        world.position,
        AutoMovieCoreQuaternion.rotateVector(
          world.rotation,
          tip.frame.translation,
        ),
      )
    : undefined;
  return (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ): IAutoMovieMotionHumanGrasp.IKey => {
    const laid: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      turn,
      wrist.rotation,
    );
    const framed: ReturnType<typeof readStrikingHeldFrame> | undefined =
      props.use.line === "along"
        ? undefined
        : readStrikingHeldFrame(grasp(wrist), { tip: tip.id }, context.offset);
    if (framed?.success === false)
      throw new Error("The prepared grasp lost its admitted working point.", { cause: framed.errors });
    const tool: IAutoMovieMotionHumanStrikingHeld.ITool | undefined = framed?.value;
    const back: number =
    tool === undefined || site !== undefined
      ? 0
      : AutoMovieCoreVector3.length(tool.tip);

  // The roll about the asked line, or the turn about the surface's normal,
  // is free in a use that names only that much: the shared chooser takes
  // it (`HumanFreedomChoice`, a wrapped freedom), the roll whose key the
  // arm, fitted within its ranges, leaves the working point nearest, the
  // closed hand's depth inside the body added as a cost. A law that
  // presents the tool chooses its roll the same way (`StrikingRoll`), so
  // the grasp is judged at the roll the law will take.
    const pivot: IAutoMovieVector3 = tool === undefined
      ? AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(wrist.rotation),
          AutoMovieCoreVector3.subtract(workingPoint!, wrist.point),
        )
      : AutoMovieCoreVector3.add(
          socket,
          AutoMovieCoreVector3.subtract(
            tool.tip,
            AutoMovieCoreVector3.scale(tool.axis, back),
          ),
        );
    function keyed(roll: number): IAutoMovieMotionHumanHand.IWrist {
      const rolled: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(rollAt(roll), laid),
      );
      return {
        point: AutoMovieCoreVector3.subtract(
          site ?? ahead,
          AutoMovieCoreQuaternion.rotateVector(rolled, pivot),
        ),
        rotation: rolled,
      };
    }

  // A use's key is the same contact-pivot goal and two-point measure the
  // presenting action uses; fitting only the wrist judges another task.
    const rolledDemand: ReturnType<NonNullable<typeof demand>> | undefined =
      tool === undefined
        ? undefined
        : demand!(
            { posture, tool, back, bound: STRIKING_ROLL_LIMITS.MISS },
            hang,
          );
    function key(roll: number): IAutoMovieMotionHumanGrasp.IKey {
      const keyedWrist: IAutoMovieMotionHumanHand.IWrist = keyed(roll);
      if (rolledDemand !== undefined)
        return rolledDemand({
          point: AutoMovieCoreVector3.add(
            keyedWrist.point,
            AutoMovieCoreQuaternion.rotateVector(
              keyedWrist.rotation,
              socket,
            ),
          ),
          rotation: keyedWrist.rotation,
        });
      return {
        posture,
        wrist: keyedWrist,
        bend: hang,
        judge: (bones: IAutoMovieResolvedBones): number => {
          const fitted: IAutoMovieResolvedBone = bones[hand]!;
          return AutoMovieCoreVector3.length(
            AutoMovieCoreVector3.subtract(
              AutoMovieCoreVector3.add(
                fitted.worldPosition,
                AutoMovieCoreQuaternion.rotateVector(
                  fitted.worldRotation,
                  pivot,
                ),
              ),
              site!,
            ),
          );
        },
      };
    }

  // Each roll fits the arm alone, on the entry's pose resolved once without it for every
  // candidate (it reads no wrist), never the whole body. Each arm fit is
  // solved cold, so a roll's miss is a function of the roll alone: the arm's
  // fit has several local optima, and one continued from another roll's
  // swivel lands where that roll left it. The chooser visits rolls an eighth
  // of a turn apart before it refines, so a continued fit made the miss
  // depend on the visiting order and on where the act's entry left the tool
  // (a camera carried turned at the side was presented aimed upward, its
  // upright roll judged 60.5 mm off where a cold fit holds it within 3.8 mm).
  // Even a roll continued from its neighbour a refinement step away moved
  // its miss by 0.5 mm.
    function missed(candidate: IAutoMovieMotionHumanGrasp.IKey): number {
      const candidateWrist: IAutoMovieMotionHumanHand.IWrist = candidate.wrist;
      const goal: IAutoMovieHumanLimbGoal = candidate.goal ?? {
      point: candidateWrist.point,
      rotation: candidateWrist.rotation,
      bend: hang,
      elbow: "strain",
    };
      const arm: IAutoMovieSeededChainFit = fit(base, goal, ["left", "right"]);
    // Both judges read the hand bone alone (the grip socket and the held
    // point ride it), so only the hand is placed.
      const bones: IAutoMovieResolvedBones = placeHand(arm.pose);
      const fitted: IAutoMovieResolvedBone = bones[hand]!;
      const kept: number =
      props.clear === undefined
        ? 0
        : Math.min(
            0,
            props.clear({
              point: fitted.worldPosition,
              rotation: fitted.worldRotation,
            }),
          );
      const miss: number = candidate.judge!(bones) - kept;
      return miss;
    }
    // Screen the 8 coarse roll seeds in preference order; stop immediately
    // when a seed already holds the working point within 0.1 mm (zero miss),
    // avoiding 15+ redundant 7-DOF swivel-sweep fits per candidate grasp.
    type Trial = { miss: number; key: IAutoMovieMotionHumanGrasp.IKey };
    const seen: Map<number, Trial> = new Map();
    const missedOnce = (deg: number): number => {
      const prior: Trial | undefined = seen.get(deg);
      if (prior !== undefined) return prior.miss;
      const candidate: IAutoMovieMotionHumanGrasp.IKey = key(deg);
      const value: number = missed(candidate);
      seen.set(deg, { miss: value, key: candidate });
      return value;
    };
    let exactRoll: number | undefined;
    for (const deg of seeds) {
      if (missedOnce(deg) <= 1e-4) {
        exactRoll = deg;
        break;
      }
    }
    const roll: number =
      exactRoll !== undefined
        ? exactRoll
        : humanFreedomChoiceChosen({
            tried: seeds.map((degrees: number): number[] => [degrees]),
            freedoms: [
              {
                kind: "wrapped",
                step:
                  props.side === "left"
                    ? -GRASP_USE_ROLL_STEP
                    : GRASP_USE_ROLL_STEP,
                period: 360,
              },
            ],
            judge: (values: readonly number[]): number[] => [
              missedOnce(values[0]!),
            ],
          }).values[0]!;
    return seen.get(roll)?.key ?? key(roll);
  };
}

/**
 * The refinement step of the roll about the tool's line when it is presented,
 * and the spacing of the rolls tried first round it, degrees (search
 * resolution: an eighth of a turn, halving to under 6).
 */
const GRASP_USE_ROLL_STEP: number = 45;
