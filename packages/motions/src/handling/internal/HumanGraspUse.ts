import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingHeldFrame } from "../../striking/internal/StrikingHeldFrame";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { HumanGraspDemand } from "./HumanGraspDemand";
import { HumanGraspUsePreparation } from "./HumanGraspUsePreparation";
import { HumanGraspWorn } from "./HumanGraspWorn";
import { prepareFitHumanLimb } from "../../posture/internal/fitHumanLimb";
import { prepareHumanHeldGrasped } from "../../compose/internal/humanHeldGrasped";
import { humanFreedomChoiceTurns } from "../../posture/internal/humanFreedomChoiceTurns";
import { humanFreedomChoiceChosen } from "../../posture/internal/HumanFreedomChoice";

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
export namespace HumanGraspUse {
  /*
   * The tool line's rise above the level line when presented, degrees, by use.
   */
  export const RISE: Readonly<
    Record<IAutoMovieMotionHumanGraspUse.IUse["line"], number>
  > = {
    forearm: 0,
    oblique: 45,
    square: 90,
    across: 0,
    along: 0,
    worn: 0,
  };

  /*
   * The turns about a handle's axis tried for a grasp chosen for a use,
   * degrees: the whole way round in steps of 30, since the side the use needs
   * may be the far one. The authored side comes first and the far side last, so
   * a grip that holds the use is met early and the search drops dearer
   * candidates before fitting their poses.
   */
  export const AROUND: readonly number[] = [
    0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180,
  ];

  /*
   * The tilts of the hand about its approach tried for a grasp chosen for a
   * use, degrees, the untilted grip first: up to 60 either way, the oblique
   * grip a blade held along the forearm takes with the rest left to the wrist's
   * deviation (provisional; a grasp chosen for the reach alone tries up to
   * 45).
   */
  export const OBLIQUE: readonly number[] = [
    0, 15, -15, 30, -30, 45, -45, 60, -60,
  ];

  /*
   * The refinement step of the roll about the tool's line when it is presented,
   * and the spacing of the rolls tried first round it, degrees (search
   * resolution: an eighth of a turn, halving to under 6).
   */
  export const ROLL: number = 45;

  /*
   * Where a tool's grip is presented for a use ahead of the body: ahead of the
   * shoulder by six tenths of the arm and a tenth below it, where a tool is
   * held to be aimed (provisional shares). The grasp chosen for a use is judged
   * with the grip there (`presented`), and a law that presents the tool puts it
   * there (`StrikingRoll.hand`), so the pose a grasp is judged at is the pose a
   * law presents.
   * Parameter bones: The body's bones where it presents the tool.
   * Parameter side: The hand.
   * Parameter yaw: The body's heading, degrees.
   * Returns: The grip socket's place, world metres.
   */
  export function place(
    bones: readonly (
      | Pick<IAutoMovieResolvedBone, "worldPosition">
      | undefined
    )[],
    side: AutoMovieHumanSide,
    yaw: number,
  ): IAutoMovieVector3 {
    function joint(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
      return (
        bones[AutoMovieEngineBoneIndex[bone]]?.worldPosition ?? {
          x: 0,
          y: 0,
          z: 0,
        }
      );
    }
    const shoulder: IAutoMovieVector3 = joint(`${side}UpperArm`);
    const elbow: IAutoMovieVector3 = joint(`${side}LowerArm`);
    const arm: number =
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(elbow, shoulder),
      ) +
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(joint(`${side}Hand`), elbow),
      );
    const heading: number = (yaw * Math.PI) / 180;
    return {
      x: shoulder.x + 0.6 * arm * Math.sin(heading),
      y: shoulder.y - 0.1 * arm,
      z: shoulder.z + 0.6 * arm * Math.cos(heading),
    };
  }

  /*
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
   * Parameter closure: The prop's world frame at grasp closure, or the entry
   * frame when omitted.
   * Returns: The key pose for the hand the arm shows for a candidate grasp.
   * An `affordance` refusal on `use` when the prop
   * declares no such working point, listing its contacts; a `parameter`
   * refusal on `use` for an `along` line ahead of the body, listing the other
   * lines.
   */
  export function prepare(
    props: HumanGraspUsePreparation.IRequest,
    closure?: IAutoMovieRigidTransform,
  ): (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanGrasp.IKey {
    // What no candidate wrist changes is read at the first candidate, so a
    // refusal it gives comes where the search first asks for the use, after
    // the first candidates' own fits and not before them.
    let present:
      | ((wrist: IAutoMovieMotionHumanHand.IWrist) => IAutoMovieMotionHumanGrasp.IKey)
      | undefined;
    return (
      wrist: IAutoMovieMotionHumanHand.IWrist,
    ): IAutoMovieMotionHumanGrasp.IKey => {
      present ??= preparePresent(
        props,
        HumanGraspUsePreparation(props, closure),
      );
      return present(wrist);
    };
  }

  function preparePresent(
    props: HumanGraspUsePreparation.IRequest,
    prepared: HumanGraspUsePreparation.IPrepared,
  ): (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanGrasp.IKey {
    const {
      context,
      held,
      world,
      tip,
      at,
      site,
      turn,
      ahead,
      socket,
      roll: rollAt,
    }: HumanGraspUsePreparation.IPrepared = prepared;

    // Worn: the key is the thing on the place it is worn (`HumanGraspWorn`).
    if (props.use.line === "worn")
      return HumanGraspWorn.prepareKey({
        context,
        held,
        world,
        tip,
        at: at!,
        site: site!,
        side: props.side,
        ...(props.use.round === undefined ? {} : { round: props.use.round }),
        ...(props.clear === undefined ? {} : { clear: props.clear }),
      });
    const affordances: readonly IAutoMovieAffordance[] =
      held.prop.affordances ?? [];
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    const hand: number = AutoMovieEngineBoneIndex[`${props.side}Hand`];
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
    const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
      context.body,
      limb,
    );
    const placeHand: ReturnType<typeof preparePoseBones> = preparePoseBones(
      context.body,
      [`${props.side}Hand`],
    );
    // The hand's own order of rolls, and its refinement's first sense with it.
    const seeds: number[] = humanFreedomChoiceTurns(ROLL, props.side);
    const demand: ReturnType<typeof HumanGraspDemand.prepareKey> =
      HumanGraspDemand.prepareKey(context.body, props.side);
    return (
      wrist: IAutoMovieMotionHumanHand.IWrist,
    ): IAutoMovieMotionHumanGrasp.IKey => {
    const laid: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      turn,
      wrist.rotation,
    );
    const inHand: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(wrist.rotation),
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          world.position,
          AutoMovieEngineQuaternion.rotateVector(
            world.rotation,
            tip.frame.translation,
          ),
        ),
        wrist.point,
      ),
    );
    const tool: IAutoMovieMotionHumanStrikingHeld.ITool | undefined =
      props.use.line === "along"
        ? undefined
        : StrikingHeldFrame.read(grasp(wrist), { tip: props.use.tip });
    const back: number =
      tool === undefined || site !== undefined
        ? 0
        : AutoMovieEngineVector3.length(tool.tip);

    // The roll about the asked line, or the turn about the surface's normal,
    // is free in a use that names only that much: the shared chooser takes
    // it (`HumanFreedomChoice`, a wrapped freedom), the roll whose key the
    // arm, fitted within its ranges, leaves the working point nearest, the
    // closed hand's depth inside the body added as a cost. A law that
    // presents the tool chooses its roll the same way (`StrikingRoll`), so
    // the grasp is judged at the roll the law will take.
    function keyed(roll: number): IAutoMovieMotionHumanHand.IWrist {
      const rolled: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(rollAt(roll), laid),
      );
      return {
        point: AutoMovieEngineVector3.subtract(
          site ?? ahead,
          AutoMovieEngineQuaternion.rotateVector(
            rolled,
            tool === undefined
              ? inHand
              : AutoMovieEngineVector3.add(
                  socket,
                  AutoMovieEngineVector3.subtract(
                    tool.tip,
                    AutoMovieEngineVector3.scale(tool.axis, back),
                  ),
                ),
          ),
        ),
        rotation: rolled,
      };
    }

    // A use's key is the same contact-pivot goal and two-point measure the
    // presenting action uses; fitting only the wrist judges another task.
    function key(roll: number): IAutoMovieMotionHumanGrasp.IKey {
      const keyedWrist: IAutoMovieMotionHumanHand.IWrist = keyed(roll);
      if (tool !== undefined)
        return demand({
          posture,
          tool,
          frame: {
            point: AutoMovieEngineVector3.add(
              keyedWrist.point,
              AutoMovieEngineQuaternion.rotateVector(
                keyedWrist.rotation,
                socket,
              ),
            ),
            rotation: keyedWrist.rotation,
          },
          back,
          bound: StrikingRoll.MISS,
        });
      return {
        posture,
        wrist: keyedWrist,
        bend: hang,
        judge: (bones: IAutoMovieResolvedBones): number => {
          const fitted: IAutoMovieResolvedBone = bones[hand]!;
          return AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(
                fitted.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  fitted.worldRotation,
                  inHand,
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
    function missed(roll: number): number {
      const candidate: IAutoMovieMotionHumanGrasp.IKey = key(roll);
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
    const roll: number = humanFreedomChoiceChosen({
      tried: seeds.map((degrees: number): number[] => [degrees]),
      freedoms: [
        {
          kind: "wrapped",
          step: props.side === "left" ? -ROLL : ROLL,
          period: 360,
        },
      ],
      judge: (values: readonly number[]): number[] => [missed(values[0]!)],
    }).values[0]!;
    const selected: IAutoMovieMotionHumanGrasp.IKey = key(roll);
    return selected;
    };
  }
}
