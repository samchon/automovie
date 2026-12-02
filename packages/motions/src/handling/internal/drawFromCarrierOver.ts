import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDrawFromCarrier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanGripFingers } from "../../compose/internal/humanGripFingers";
import { drawFromCarrierPulling } from "./drawFromCarrierPulling";

/*
 * The draw over a carrier: a seated rider drawing from a carrier worn on its
 * body. The carrier action keeps the body; the draw claims only its hands and
 * arms, and their goals ride the bone the carrier is worn on, so the hands
 * follow the line as the body moves under the rider. The path is the grounded
 * draw's, carried into that bone's frame at the entry; the trunk's turn of a
 * long draw is the carrier's, so it is left out.
 */
export function drawFromCarrierOver(
  over: drawFromCarrierOver.IOver,
): IAutoMovieMotionHumanActionPlan {
  const {
    context,
    side,
    prop,
    from,
    line,
    duration,
    transport,
    bend,
    use,
    pulled,
    retreat,
  }: drawFromCarrierOver.IOver = over;
  const worn: IAutoMovieMotionHumanProp["worn"] = context.prop(from.prop).prop
    .worn;
  const frame: AutoMovieHumanoidBone =
    worn !== undefined && worn.subject === context.subject ? worn.bone : "hips";
  const at: IAutoMovieResolvedBone = preparePoseBones(context.body, [frame])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[frame]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    at.worldRotation,
  );
  function local(p: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(p, at.worldPosition),
    );
  }
  function turn(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, q),
    );
  }
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );
  const part: IAutoMovieMotionHumanContactWindow["part"] = `${side}Hand`;
  function prepareGoal(
    wrist: IAutoMovieMotionHumanPrehension.ITransport,
    elbow: IAutoMovieVector3,
  ): (t: number) => IAutoMovieHumanLimbGoal {
    const bend: IAutoMovieVector3 = local(elbow);
    return (t: number): IAutoMovieHumanLimbGoal => ({
      point: local(wrist.wrist(t)),
      rotation: turn(wrist.turn(t)),
      bend,
      on: frame,
    });
  }
  const drawing: (t: number) => IAutoMovieHumanLimbGoal = prepareGoal(
    transport,
    bend,
  );
  const pulling: ((t: number) => IAutoMovieHumanLimbGoal) | undefined =
    pulled === null || retreat === null
      ? undefined
      : prepareGoal(retreat, pulled.bend);
  const travelled: number = AutoMovieEngineVector3.length(line);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    end: duration,
    events: [
      { name: "unseated", ratio: 0 },
      { name: "drawn", ratio: 1 },
    ],
    contacts: [
      ...base.contacts,
      {
        part,
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "prop", subject: prop, carries: false },
      },
      {
        part,
        kind: "grip",
        start: 1,
        end: 1,
        support: { kind: "prop", subject: prop },
      },
      ...(pulled === null
        ? []
        : [
            {
              part: pulled.part,
              kind: "grip" as const,
              from: 0,
              to: 1,
              support: { kind: "prop" as const, subject: from.prop },
            },
          ]),
    ],
    channels: [
      `${side}Arm`,
      `${side}Hand`,
      ...(pulled === null
        ? []
        : ([`${pulled.side}Arm`, `${pulled.side}Hand`] as const)),
    ],
    mounts: [{ prop, onto: from.prop, point: from.slide, start: 0 }],
    ...(pulled === null
      ? {}
      : { wears: [{ prop: from.prop, bone: pulled.bone, start: 1 }] }),
    drives: [
      {
        prop: from.prop,
        articulation: from.slider,
        start: 0,
        end: 1,
        travel: (t: number): number =>
          travelled * share(Math.min(1, Math.max(0, t / duration))),
      },
    ],
    holds: [
      {
        side,
        prop,
        start: 1,
        fingers: prepareHumanGripFingers(side)(context.entry.pose),
        ...(use === undefined ? {} : { use }),
      },
    ],
    posture: (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.min(duration, Math.max(0, t));
      const posture: IAutoMovieMotionHumanPosture = base.posture(
        clamped,
        channels,
        projection,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      if (side === "left") limbs.leftArm = drawing(clamped);
      else limbs.rightArm = drawing(clamped);
      if (pulled !== null && pulling !== undefined) {
        if (pulled.side === "left") limbs.leftArm = pulling(clamped);
        else limbs.rightArm = pulling(clamped);
      }
      return { ...posture, limbs };
    },
  };
}

/*
 * `drawFromCarrierOver` and its records.
 */
export namespace drawFromCarrierOver {
  /*
   * What a draw over a carrier is planned from, as the grounded draw read it.
   */
  export interface IOver {
    /*
     * The action's context, its carrier present.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDrawFromCarrier>;
    /*
     * The drawing hand.
     */
    side: AutoMovieHumanSide;
    /*
     * The drawn object.
     */
    prop: string;
    /*
     * The carrier and its affordances.
     */
    from: IAutoMovieMotionHumanDrawFromCarrier.IFrom;
    /*
     * The draw line, world metres at the entry.
     */
    line: IAutoMovieVector3;
    /*
     * The draw's length, seconds.
     */
    duration: number;
    /*
     * The drawing wrist's transport, world at the entry.
     */
    transport: IAutoMovieMotionHumanPrehension.ITransport;
    /*
     * The drawing elbow's hint, world at the entry.
     */
    bend: IAutoMovieVector3;
    /*
     * The hand's use of the object.
     */
    use: IAutoMovieMotionPropHold["use"];
    /*
     * The other hand's pull, when it pulls.
     */
    pulled: drawFromCarrierPulling.IPulled | null;
    /*
     * The pulling wrist's transport, world at the entry.
     */
    retreat: IAutoMovieMotionHumanPrehension.ITransport | null;
  }
}
