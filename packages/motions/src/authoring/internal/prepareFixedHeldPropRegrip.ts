import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCustodyGrip } from "../../compose/internal/humanCustodyGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { humanRegripShifted } from "../../compose/internal/humanRegripShifted";
import { humanRegripSite } from "../../compose/internal/humanRegripSite";
import { humanRegripStill } from "../../compose/internal/humanRegripStill";
import { prepareMotionIntervalProgress } from "../../compose/internal/motionIntervalProgress";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";

/**
 * Shift a rigid prop to a fixed site while the displayed wrist holds still.
 *
 * The shift uses the existing grasp placement and the same grip producer as
 * a continued carry. Its contact supplies the change to the grip's stored
 * offset. No placement, launch or new closure event is published.
 */
export function prepareFixedHeldPropRegrip(
  context: IAutoMovieMotionHumanActionContext,
  held: IAutoMovieMotionHumanHeld.IHeld,
  move: Exclude<IAutoMovieMotionHumanCustody.IRegripMove, { type: "pass" }>,
  { start, end, motionEnd }: IWindow,
): IAutoMovieMotionHumanPreparedPart {
  if (start < 0 || end > motionEnd)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: end,
      reason: "the complete regrip window must lie within its action",
      fix: "place both regrip boundaries within the action phases",
    });

  const { side, prop: subject, frame: initial } = held;
  const prop: IAutoMovieMotionHumanProp = context.prop(subject).prop;
  const id: string = move.type === "twist" ? move.axis : move.site.site;
  const site: IAutoMovieAffordance = humanRegripSite(prop, id);
  if (move.type === "twist")
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "move.axis",
      value: id,
      reason:
        "an exact twist needs a bounded arm path about the declared axis from the displayed grip, including the wrist's available rotation throughout the arc",
      fix: "supply a prepared arm trajectory that preserves the axis and requested rotation",
    });
  if (move.type === "roll") {
    if (site.radius === undefined || site.radius <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "move.site",
        value: id,
        reason: "the rolled site needs a positive radius",
        fix: "declare the round site's radius in metres",
      });
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "move.site",
      value: id,
      reason:
        "an exact roll needs the displayed starting pad contact and a tangent pad-contact path across the hand",
      fix: "supply pad contacts and their path on the rolling surface",
    });
  }

  const other: "left" | "right" = side === "left" ? "right" : "left";
  if (
    context.entry.holds[other] === subject ||
    prop.fixed === true ||
    prop.motion !== undefined ||
    prop.soft !== undefined ||
    prop.point !== undefined ||
    prop.poseAt !== undefined ||
    (prop.hasArticulations ??
      (prop.articulate !== undefined || prop.articulateSite !== undefined)) ||
    site.rides !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: subject,
      reason: "a fixed-site shift needs one holding hand and rigid prop geometry",
      fix: "use a portable rigid prop with a grip site fixed in its own frame",
    });

  const socket: IAutoMovieVector3 = HumanHand.prepareOffset(
    context.body,
    side,
    "grip",
  )().point;
  const settled: IAutoMovieRigidTransform = humanRegripShifted(
    context,
    side,
    prop,
    IDENTITY,
    id,
    socket,
  );
  const inverse: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.inverse(initial);
  const final: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(settled)(inverse);
  const position: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(initial.position, settled.position);
  const rotation: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(IDENTITY.rotation, final.rotation);
  const from: number = start / motionEnd;
  const to: number = end / motionEnd;
  const progress: (ratio: number) => number =
    prepareMotionIntervalProgress(from, to);

  const { hand, goal } = humanRegripStill(context, side);
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  const fixed: IAutoMovieHumanLimbGoal = {
    point: hand.position,
    rotation: hand.rotation,
    bend: goal.bend,
    reach: "exact",
  };
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: { [limb]: fixed },
  };
  return prepareHumanPlan(
    {
      end: motionEnd,
      events: [],
      posture: (): IAutoMovieMotionHumanPosture => posture,
      contacts: [
        {
          ...humanCustodyGrip(side, subject, 0, 1),
          inHand(ratio: number): IAutoMovieRigidTransform {
            if (ratio <= from) return IDENTITY;
            if (ratio >= to) return final;
            const u: number = progress(ratio);
            const turn: IAutoMovieQuaternion = rotation(u);
            // Drake's rigid composition gives D * start = sampled offset.
            return {
              position: AutoMovieEngineVector3.subtract(
                position(u),
                AutoMovieEngineQuaternion.rotateVector(turn, initial.position),
              ),
              rotation: turn,
            };
          },
        },
      ],
      holds: [humanHeldHold(context, held)],
    },
    { name: `regrip:${side}:${subject}`, start, end, channels: [limb] },
  );
}

/** Action seconds at the move's boundaries and the end of its action. */
interface IWindow {
  start: number;
  end: number;
  motionEnd: number;
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
