import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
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
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { HumanGraspDemand } from "./HumanGraspDemand";
import { HumanGraspUsePreparation } from "./HumanGraspUsePreparation";
import { HumanGraspWorn } from "./HumanGraspWorn";
import { fitHumanLimb } from "../../posture/internal/fitHumanLimb";
import { humanHeldGrasped } from "../../compose/internal/humanHeldGrasped";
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
   * the body faces.
   * Parameter props: The action's context, the prop and its handle, the hand, the
   * hand the arm shows for the candidate grasp, the use, and how far the
   * closed hand at a wrist keeps out of the body's other parts, metres,
   * negative inside (every roll alike when absent).
   * Parameter closure: The prop's world frame at grasp closure, or the entry frame
   * when omitted.
   * Returns: The key pose.
   * An `affordance` refusal on `use` when the prop
   * declares no such working point, listing its contacts; a `parameter`
   * refusal on `use` for an `along` line ahead of the body, listing the other
   * lines.
   */
  export function presented(
    props: IAutoMovieMotionHumanGraspUse.IPresentedProps,
    closure?: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanGrasp.IKey {
    return prepare(props, closure)(props.wrist);
  }

  /*
   * The presented key of every candidate grasp of one pickup (`presented`),
   * for a search that tries many wrists against one use. What no candidate
   * wrist changes is read once, at the first candidate, so a refusal it gives
   * comes where `presented` gives it: the use's contacts, lines and place, the
   * hanging elbow and the entry resolved without the presenting arm. Each key
   * is the value `presented` gives for that wrist.
   * Parameter props: The request, without a candidate wrist.
   * Parameter closure: The prop's world frame at grasp closure, or the entry
   * frame when omitted.
   * Returns: The key for a candidate wrist.
   */
  export function prepare(
    props: HumanGraspUsePreparation.IRequest,
    closure?: IAutoMovieRigidTransform,
  ): (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanGrasp.IKey {
    let shared: IShared | undefined;
    return (
      wrist: IAutoMovieMotionHumanHand.IWrist,
    ): IAutoMovieMotionHumanGrasp.IKey => {
      shared ??= {
        prepared: HumanGraspUsePreparation(props, closure),
        hang: AutoMovieMotionHumanBend.hang(
          props.context.body,
          props.context.entry.posture,
          props.side,
        ),
        base: undefined,
      };
      return present({ ...props, wrist }, shared);
    };
  }

  /*
   * What one pickup's candidates share.
   */
  interface IShared {
    prepared: HumanGraspUsePreparation.IPrepared;
    hang: IAutoMovieVector3;

    /*
     * The entry resolved without the presenting arm, at the first roll fitted.
     */
    base: IAutoMoviePose | undefined;
  }

  function present(
    props: IAutoMovieMotionHumanGraspUse.IPresentedProps,
    shared: IShared,
  ): IAutoMovieMotionHumanGrasp.IKey {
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
    }: HumanGraspUsePreparation.IPrepared = shared.prepared;
    const laid: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      turn,
      props.wrist.rotation,
    );

    // Worn: the key is the thing on the place it is worn (`HumanGraspWorn`).
    if (props.use.line === "worn")
      return HumanGraspWorn.key({
        context,
        held,
        world,
        tip,
        at: at!,
        site: site!,
        side: props.side,
        wrist: props.wrist,
        ...(props.use.round === undefined ? {} : { round: props.use.round }),
        ...(props.clear === undefined ? {} : { clear: props.clear }),
      });
    const inHand: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(props.wrist.rotation),
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          world.position,
          AutoMovieEngineQuaternion.rotateVector(
            world.rotation,
            tip.frame.translation,
          ),
        ),
        props.wrist.point,
      ),
    );
    const tool: IAutoMovieMotionHumanStrikingHeld.ITool | undefined =
      props.use.line === "along"
        ? undefined
        : StrikingHeld.read(
            humanHeldGrasped(
              context.body,
              props.side,
              props.prop,
              world,
              held.prop.affordances ?? [],
              props.wrist,
            ),
            { tip: props.use.tip },
          );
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

    // A roll's elbow is left to the body (`HumanPosture.IGoal.elbow`): the
    // fit takes the place of least strain among those that turn the hand
    // best, in its own sweep, and the hanging arm's place is only where no
    // place is legal, as the least-strain place falls back to it.
    const hang: IAutoMovieVector3 = shared.hang;

    // A use's key is the same contact-pivot goal and two-point measure the
    // presenting action uses; fitting only the wrist judges another task.
    function key(roll: number): IAutoMovieMotionHumanGrasp.IKey {
      const wrist: IAutoMovieMotionHumanHand.IWrist = keyed(roll);
      if (tool !== undefined)
        return HumanGraspDemand.key(context.body, {
          posture: context.entry.posture,
          tool,
          frame: {
            point: AutoMovieEngineVector3.add(
              wrist.point,
              AutoMovieEngineQuaternion.rotateVector(wrist.rotation, socket),
            ),
            rotation: wrist.rotation,
          },
          back,
          bound: StrikingRoll.MISS,
        });
      return {
        posture: context.entry.posture,
        wrist,
        bend: hang,
        judge: (bones: IAutoMovieResolvedBones): number => {
          const hand: IAutoMovieResolvedBone =
            bones[AutoMovieEngineBoneIndex[`${props.side}Hand`]]!;
          return AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(
                hand.worldPosition,
                AutoMovieEngineQuaternion.rotateVector(
                  hand.worldRotation,
                  inHand,
                ),
              ),
              site!,
            ),
          );
        },
      };
    }

    // Each roll fitted once, however often the search comes back to it: the
    // arm alone, on the entry's pose resolved once without it for every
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
    const fitted: Map<number, number> = new Map();
    function missed(roll: number): number {
      const known: number | undefined = fitted.get(roll);
      if (known !== undefined) return known;
      const candidate: IAutoMovieMotionHumanGrasp.IKey = key(roll);
      const wrist: IAutoMovieMotionHumanHand.IWrist = candidate.wrist;
      const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      limbs[`${props.side}Arm`] = candidate.goal ?? {
        point: wrist.point,
        rotation: wrist.rotation,
        bend: hang,
        elbow: "strain",
      };
      if (shared.base === undefined) {
        const without: IAutoMovieMotionHumanPosture["limbs"] = {
          ...posture.limbs,
        };
        delete without[`${props.side}Arm`];
        shared.base = resolveHumanPosture(context.body, {
          ...posture,
          limbs: without,
        }).pose;
      }
      const arm: IAutoMovieSeededChainFit = fitHumanLimb(
        context.body,
        shared.base,
        `${props.side}Arm`,
        limbs[`${props.side}Arm`]!,
        ["left", "right"],
      );
      // Both judges read the hand bone alone (the grip socket and the held
      // point ride it), so only the hand is placed.
      const bones: IAutoMovieResolvedBones = poseBones(context.body, arm.pose, [
        `${props.side}Hand`,
      ]);
      const hand: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex[`${props.side}Hand`]]!;
      const kept: number =
        props.clear === undefined
          ? 0
          : Math.min(
              0,
              props.clear({
                point: hand.worldPosition,
                rotation: hand.worldRotation,
              }),
            );
      const miss: number = candidate.judge!(bones) - kept;
      fitted.set(roll, miss);
      return miss;
    }
    // The hand's own order of rolls, and its refinement's first sense with it.
    const seeds: number[] = humanFreedomChoiceTurns(ROLL, props.side);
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
    fitted.clear();
    return selected;
  }
}
