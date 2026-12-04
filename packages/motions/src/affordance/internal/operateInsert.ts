import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanHand } from "../../posture/internal/HumanHand";
import {
  preparePlaceHumanHandSurface,
} from "../../internal/hand-placement/preparePlaceHumanHandSurface";
import { prepareStrikingRollHand } from "../../internal/striking-held/prepareStrikingRollHand";
import { readStrikingHeldTool } from "../../internal/striking-held/readStrikingHeldTool";

/*
 * Inserting a held prop along a socket's axis: a rammer down a bore, a sword
 * into its scabbard, a magazine into its well, an arrow back into a quiver, a
 * key into a lock.
 *
 * The hand holds the prop as it entered the operation (`StrikingHeld`) and the
 * goal is the prop's working point (`tip`) on the socket's axis: at the
 * socket's mouth when the stroke begins, then pushed in along the axis, the
 * inverse of the socket's outward normal, by `depth`. The prop's line is kept
 * on the axis, so the hand's place and turn follow from the prop's own line as
 * the hand holds it (`prepareStrikingRollHand`), and the elbow is placed by the bend
 * search. With `withdraw` the prop is drawn back out over the second half of
 * the stroke along the same axis: the depth at a progress `p` of the stroke is
 * `depth (1 - cos 2 pi p) / 2`, at rest at the mouth, at the bottom and at the
 * mouth again, so the reversal at the bottom has no jump in speed. Without it
 * the depth is `depth p`, and the prop is left home.
 */
export namespace operateInsert {
  /*
   * Prepare how far the working point is in at a ratio of the stroke.
   * Parameter mechanism: The insertion, its depth resolved (`operateInsertRoute`).
   * Returns: Metres along the axis from the mouth, at a ratio of the stroke:
   * 0 at its start, 1 at its end.
   */
  export function prepareDepth(
    mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
  ): (ratio: number) => number {
    const depth: number = mechanism.depth!;
    return mechanism.withdraw === true
      ? (ratio: number): number =>
          (depth * (1 - Math.cos(2 * Math.PI * ratio))) / 2
      : (ratio: number): number => depth * ratio;
  }

  /*
   * The distance the working point travels in the stroke, metres: in, and out
   * again when withdrawn.
   * Parameter mechanism: The insertion, its depth resolved (`operateInsertRoute`).
   * Returns: Metres.
   */
  export function travel(
    mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
  ): number {
    return mechanism.depth! * (mechanism.withdraw === true ? 2 : 1);
  }

  /*
   * The held prop as the hand holds it at the operation's entry, with its
   * working point, read once per plan.
   * Parameter context: The operation's context.
   * Parameter mechanism: The insertion.
   * Parameter side: The holding hand.
   * Returns: The held tool.
   */
  export function tool(
    context: IAutoMovieMotionHumanActionContext,
    mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanStrikingHeld.ITool {
    return readStrikingHeldTool(context, side, mechanism.prop, {
      tip: mechanism.tip ?? "tip",
    });
  }
  /*
   * Share original fixed insertion geometry between complete arm targets and
   * the lean's actual wrist-only reach observations. Both retain the original
   * actual roll ranks, refinement and fits at every current pose; only full
   * targets request their default elbow sweep. The fixed axis, roll grid and
   * grip offset survive for this plan, while each query's hand/wrist frames are
   * fresh and never retained by the producer.
   */
  export function prepareMoving(
    context: IAutoMovieMotionHumanActionContext,
    mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    socket: IAutoMovieMotionHumanOperateInsert.ITargetSocket,
  ): IPrepareMovingResult {
    const side: AutoMovieHumanSide = tool.side;
    const handAt: ReturnType<typeof prepareGrip> = prepareGrip(
      context,
      mechanism,
      tool,
      socket,
    );
    const grip: IAutoMovieVector3 = HumanHand.prepareOffset(
      context.body,
      side,
      "grip",
      "relaxed",
    )().point;
    const place: ReturnType<typeof preparePlaceHumanHandSurface> =
      preparePlaceHumanHandSurface(grip);
    const solve: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve> =
      AutoMovieMotionHumanBend.prepareSolve({
        body: context.body,
        side,
        fallback: "hang",
      });
    function placed(
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IPrepareMovingPlaced {
      const hand: IAutoMovieMotionHumanStrikingHeld.IHandFrame = handAt(
        posture,
        ratio,
      );
      return {
        hand,
        wrist: place(hand.point, hand.rotation),
      };
    }
    return {
      wrist: (
        posture: IAutoMovieMotionHumanPosture,
        ratio: number,
      ): IAutoMovieMotionHumanHand.IWrist => placed(posture, ratio).wrist,
      target: (
        posture: IAutoMovieMotionHumanPosture,
        ratio: number,
      ): IAutoMovieMotionHumanArmTarget.ITarget => {
        const { hand, wrist }: ReturnType<typeof placed> = placed(
          posture,
          ratio,
        );
        return {
          surface: "grip",
          shape: "relaxed",
          point: hand.point,
          rotation: hand.rotation,
          bend: solve({
            posture,
            point: wrist.point,
            rotation: hand.rotation,
          }),
        };
      },
    };
  }

  /** Admit and place the held tool at its insertion depth on this posture. */
  export function prepareGrip(
    context: IAutoMovieMotionHumanActionContext,
    mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
    tool: IAutoMovieMotionHumanStrikingHeld.ITool,
    socket: IAutoMovieMotionHumanOperateInsert.ITargetSocket,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(socket.normal),
      -1,
    );
    const read: ReturnType<typeof prepareStrikingRollHand> = prepareStrikingRollHand(
      context,
      tool,
      0,
      inward,
      0,
    );
    const depth: ReturnType<typeof prepareDepth> = prepareDepth(mechanism);
    return (posture, ratio): IAutoMovieMotionHumanStrikingHeld.IHandFrame =>
      read(
        AutoMovieEngineVector3.add(
          socket.point,
          AutoMovieEngineVector3.scale(inward, depth(ratio)),
        ),
        posture,
      );
  }
}

/*
 * The record of `IPrepareMovingPlaced`'s site.
 */
type IPrepareMovingPlaced = {
  hand: IAutoMovieMotionHumanStrikingHeld.IHandFrame;
  wrist: IAutoMovieMotionHumanHand.IWrist;
};

/*
 * The record of `IPrepareMovingResult`'s site.
 */
type IPrepareMovingResult = {
  target: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
  wrist: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanHand.IWrist;
};
