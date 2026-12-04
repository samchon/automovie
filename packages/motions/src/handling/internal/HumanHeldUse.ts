import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanHeldUse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_GRASP_TURNS } from "../../compose/internal/HUMAN_GRASP_TURNS";
import { HumanGraspTarget } from "../../compose/internal/HumanGraspTarget";
import type { IHumanGraspFrame } from "../../compose/internal/IHumanGraspFrame";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanHandForm } from "../../compose/internal/humanHandForm";
import { motionHumanArmStated } from "../../compose/internal/motionHumanArmStated";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanGraspHand } from "../../compose/internal/prepareHumanGraspHand";
import { prepareHumanGraspReachAround } from "../../compose/internal/prepareHumanGraspReachAround";
import { prepareHumanGraspSearch } from "../../compose/internal/prepareHumanGraspSearch";
import { prepareHumanGripBones } from "../../compose/internal/prepareHumanGripBones";
import { prepareHumanGripChain } from "../../compose/internal/prepareHumanGripChain";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanCollidersReading } from "../../internal/collider-distance/prepareHumanCollidersReading";
import { prepareHumanFrameLocal } from "../../posture/internal/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HumanGraspUse } from "./HumanGraspUse";

/*
 * A held tool used as the grasp it was taken up by presents it: the act that
 * works with it keeps the hand's rotation the grasp was chosen to hold at the
 * place of use (`HumanGraspUse.prepare`), so it asks the wrist only what the
 * grip was taken for, and a second hand that steadies the tool (a camera's
 * other end) is laid on the tool's other handle where the first hand carries
 * it.
 */
export namespace HumanHeldUse {
  /*
   * The digits whose phalanges and tips a held tool's hand keeps out of the
   * body.
   */
  export const DIGITS: readonly IAutoMovieMotionHumanGrip.Digit[] = [
    "Thumb",
    "Index",
    "Middle",
    "Ring",
    "Little",
  ];

  /*
   * The key of an act that keeps the grasp a held tool was taken up by, or null
   * when it keeps none: the act's statement checked, then `key`.
   * Parameter context: The action's context.
   * Parameter side: The holding hand.
   * Parameter kept: What the act states of the held tool.
   * Parameter region: The region of the performer's own the act works at; null when
   * it works elsewhere (a partner, a sheet).
   * Returns: The key, or null without a grasp.
   * A `parameter` refusal on `other` when it comes
   * without a grasp, and on `grasp` when it comes without a prop, a point or
   * a region of the performer's own.
   */
  export function kept(
    context: Pick<IAutoMovieMotionHumanActionContext, KeptContext>,
    side: AutoMovieHumanSide,
    kept: IAutoMovieMotionHumanHeldUse.IKept,
    region: AutoMovieHumanoidRegion | null,
  ): IAutoMovieMotionHumanGrasp.IKey | null {
    if (kept.grasp === undefined) {
      if (kept.other !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "other",
          value: kept.other,
          feasible: null,
          reason:
            "a second hand is laid on a held prop where the kept grasp presents it, and this act keeps no grasp",
          fix: "name the grasp the prop was taken up by, or leave out the other handle",
        });
      return null;
    }
    if (kept.prop === undefined || kept.point === undefined || region === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "grasp",
        value: kept.grasp,
        feasible: null,
        reason:
          "a grasp kept through an act brings a held prop's point to a region of the performer's own body, and this act names no held prop, no point or no such region",
        fix: `pick up a prop by a ${kept.grasp.handle} handle for this use${kept.point === undefined ? "" : ` with its ${kept.point}`} and name it as the prop, at a region of the performer's own body, or leave out the grasp`,
      });
    return key(context, side, kept.prop, kept.point, kept.grasp, region);
  }

  /*
   * The pose a held tool is used in at a region of the performer's own: the
   * use's key (`HumanGraspUse.prepare`) with the region as the use's place,
   * from the hand as the entry holds it, turned about the line as the grasp was
   * judged (`HumanGraspUse.prepare`'s chooser), the closed hand kept out of the
   * body.
   * Parameter context: The action's context.
   * Parameter side: The holding hand.
   * Parameter prop: The held prop's subject id.
   * Parameter point: The prop's working point, one of its affordance ids.
   * Parameter grasp: The grasp it was taken up by.
   * Parameter region: The region of the performer's own the point is brought to.
   * Returns: The key: the wrist, its rotation and the elbow's hint.
   * As `HumanGraspUse.prepare` does for a point the
   * prop lacks.
   */
  export function key(
    context: Pick<IAutoMovieMotionHumanActionContext, KeyContext>,
    side: AutoMovieHumanSide,
    prop: string,
    point: string,
    grasp: IAutoMovieMotionHumanHeldUse.IGrasp,
    region: AutoMovieHumanoidRegion,
  ): IAutoMovieMotionHumanGrasp.IKey {
    const body: IAutoMovieMotionHumanBody = context.body;
    const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
      context.entry.pose,
    );
    const hand: IAutoMovieResolvedBone | undefined =
      bones[AutoMovieEngineBoneIndex[`${side}Hand`]];

    // The closed hand as the entry holds it, in the hand's frame: each
    // phalanx's joint centre and each digit's tip, with the digit's radius;
    // and the body it must stay out of, all of it but that arm and hand.
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      hand?.worldRotation ?? AutoMovieEngineQuaternion.identity(),
    );
    function local(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, hand?.worldPosition ?? point),
      );
    }
    const digits: IKeyDigitsItem[] = [];
    const chainOf: ReturnType<typeof prepareHumanGripChain> =
      prepareHumanGripChain(body, side);
    const bonesOf: ReturnType<typeof prepareHumanGripBones> =
      prepareHumanGripBones(side);
    for (const digit of DIGITS) {
      const chain: ReturnType<typeof chainOf> = chainOf(digit);
      // A joint centre closes the phalanx before it and opens its own, so it
      // takes the wider of their radii; the tip ends the distal phalanx.
      let distal: IAutoMovieResolvedBone | undefined;
      for (let index: number = 0; index < chain.bones.length; ++index) {
        const phalanx: IAutoMovieResolvedBone | undefined =
          bones[AutoMovieEngineBoneIndex[chain.bones[index]!]];
        if (phalanx === undefined) continue;
        digits.push({
          point: local(phalanx.worldPosition),
          radius: Math.max(chain.radii[index]!, chain.radii[index - 1] ?? 0),
        });
        distal = phalanx;
      }
      if (distal !== undefined)
        digits.push({
          point: local(
            AutoMovieEngineVector3.add(
              distal.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(
                distal.worldRotation,
                chain.tip,
              ),
            ),
          ),
          radius: chain.radii.at(-1)!,
        });
    }
    // The holding arm's own bones, by their place in the pose.
    const holding: boolean[] = [];
    for (const bone of [
      `${side}UpperArm`,
      `${side}LowerArm`,
      `${side}Hand`,
      ...DIGITS.flatMap(
        (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
          bonesOf(digit),
      ),
    ] as const)
      holding[AutoMovieEngineBoneIndex[bone]] = true;
    const apart: IAutoMovieResolvedBones = bones.map(
      (
        frame: IAutoMovieResolvedBone | undefined,
        index: number,
      ): IAutoMovieResolvedBone | undefined =>
        frame !== undefined && holding[index] === true ? undefined : frame,
    );
    const geometry: ReturnType<ReturnType<typeof prepareHumanCollidersReading>> =
      prepareHumanCollidersReading(body)(apart);
    function clear(wrist: IAutoMovieMotionHumanHand.IWrist): number {
      let least: number = Infinity;
      for (const digit of digits) {
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          wrist.point,
          AutoMovieEngineQuaternion.rotateVector(wrist.rotation, digit.point),
        );
        least = Math.min(
          least,
          geometry.segment(point, point).distance - digit.radius,
        );
      }
      return least;
    }
    const use: Parameters<typeof HumanGraspUse.prepare>[0] = {
      context,
      prop,
      handle: grasp.handle,
      side,
      use: { tip: point, line: grasp.line, at: { region } },
      clear,
    };
    return HumanGraspUse.prepare(use)({
      point: hand?.worldPosition ?? { x: 0, y: 0, z: 0 },
      rotation: hand?.worldRotation ?? AutoMovieEngineQuaternion.identity(),
    });
  }

  /*
   * The other hand on a held tool's other handle: its reach, hold and return
   * planned as one trajectory over the span the act's own weight states
   * (`motionHumanArmStated`), from its entry angles to the grasp of
   * that handle where the holding hand's goal puts the tool at each second, so
   * it meets the tool as the tool arrives and leaves it as it goes. The turn
   * about the handle is chosen once, the one the arm reaches best with the tool
   * at its use (`humanGraspReachable`), and the arm is held to that solution.
   * Parameter props: The act's context and clock, the holding hand and its goal,
   * the tool, the other handle, the tool's pose at its use and the weight.
   * Returns: The other arm and its fingers, the arm carrying the grip's window
   * from `ready` to `relax`.
   * When the holding hand does not hold the prop, or the
   * prop lacks the handle or colliders.
   */
  export function second(
    props: IAutoMovieMotionHumanHeldUse.ISecondProps,
  ): IAutoMovieMotionHumanPrimitive[] {
    const { context, clock } = props;
    const body: IAutoMovieMotionHumanBody = context.body;
    const other: AutoMovieHumanSide = props.side === "right" ? "left" : "right";
    const place: ReturnType<typeof prepareHumanGraspHand> =
      prepareHumanGraspHand(body, other);
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      props.side,
      props.prop,
    );
    const record: IAutoMovieMotionHumanProp = context.prop(props.prop).prop;
    const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      HumanHand.prepareOffset(body, props.side, "grip")().point,
      held.frame.position,
    );

    // The other handle where a wrist of the holding hand puts the tool.
    const prepared: ReturnType<typeof HumanGraspTarget> = HumanGraspTarget(
      record,
      props.handle,
    );
    function target(wrist: IAutoMovieMotionHumanHand.IWrist): IHumanGraspFrame {
      return prepared.frame({
        position: AutoMovieEngineVector3.add(
          wrist.point,
          AutoMovieEngineQuaternion.rotateVector(wrist.rotation, socket),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            wrist.rotation,
            held.frame.rotation,
          ),
        ),
      });
    }

    // The turn about the handle the other arm reaches best with the tool
    // at its use, and the elbow the arm takes there, carried with the body
    // as the place it falls back to where no place is legal.
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const used: IHumanGraspFrame = target(props.key.wrist);
    const around: ReturnType<typeof prepareHumanGraspReachAround> =
      prepareHumanGraspReachAround(used);
    const chosen: IAutoMovieMotionHumanGrasp.IReach = prepareHumanGraspSearch(
      body,
      other,
    )(
      entry,
      AutoMovieMotionHumanBend.prepareHang(body, other)(entry),
    )(
      (turn: number, tilt: number): IAutoMovieMotionHumanHand.IWrist =>
        place(around(turn), tilt),
      [0],
      undefined,
      HUMAN_GRASP_TURNS,
    );
    const hint: IAutoMovieVector3 = prepareHumanFrameLocal({
      origin: entry.root,
      yaw: entry.yaw,
    })(
      preparePoseBones(body, [`${other}LowerArm`])(chosen.pose)[
        AutoMovieEngineBoneIndex[`${other}LowerArm`]
      ]!.worldPosition,
    );
    // The other hand's reach, hold and return, as its weight states them.
    const span: IAutoMovieMotionHumanArmPlanned.ISpan | undefined =
      motionHumanArmStated(props.weight, 0, clock.end);
    const arm: IAutoMovieMotionHumanPrimitive = humanArmCarryCarried({
      body,
      side: other,
      start: 0,
      end: clock.end,
      rest: prepareHumanArmAnglesAngles(other)(context.entry.pose),
      weight: props.weight,
      ...(span === undefined ? {} : { span }),
      goal: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieHumanLimbGoal => {
        const first: IAutoMovieHumanLimbGoal = props.goal(posture, t);
        const wrist: IAutoMovieMotionHumanHand.IWrist = place(
          prepareHumanGraspReachAround(
            target({
              point: first.point,
              rotation: first.rotation ?? props.key.wrist.rotation,
            }),
          )(chosen.turn),
          chosen.tilt,
        );
        return {
          point: wrist.point,
          rotation: wrist.rotation,
          bend: prepareHumanFramePoint({
            origin: posture.root,
            yaw: posture.yaw,
          })(hint),

          // The elbow is left to the body, on the grasp's own side
          // (`reference`): the one place an elbow is chosen.
          elbow: "strain",
          reference: chosen.reference,
        };
      },
    });
    return [
      {
        ...arm,
        contacts: [
          {
            part: `${other}Hand`,
            kind: "grip",
            start: clock.time("ready") / clock.end,
            end: clock.time("relax") / clock.end,
            support: { kind: "prop", subject: props.prop },
          } satisfies IAutoMovieMotionHumanContactWindow,
        ],
      },
      humanHandForm(clock, other, ["start", "ready"], ["relax", "end"], "fist"),
    ];
  }
}

/*
 * The record of `IKeyDigitsItem`'s site.
 */
type IKeyDigitsItem = { point: IAutoMovieVector3; radius: number };

/*
 * The alternatives of `KeyContext`'s site.
 */
type KeyContext = "body" | "entry" | "offset" | "prop";

/*
 * The alternatives of `KeptContext`'s site.
 */
type KeptContext = "body" | "entry" | "offset" | "prop";
