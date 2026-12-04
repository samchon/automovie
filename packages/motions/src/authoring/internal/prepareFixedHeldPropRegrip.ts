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

import { humanCustodyGrip } from "../../internal/prop-custody/humanCustodyGrip";
import { humanHeldHold } from "../../internal/held-prop/humanHeldHold";
import { humanRegripShifted } from "../../internal/held-regrip/humanRegripShifted";
import { humanRegripSite } from "../../internal/held-regrip/humanRegripSite";
import { humanRegripStill } from "../../internal/held-regrip/humanRegripStill";
import { prepareMotionIntervalProgress } from "../../internal/phase-clock/prepareMotionIntervalProgress";
import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareCustodyAxialTurn } from "../../internal/prepared-tracks/prepareCustodyAxialTurn";
import { prepareCustodyRollOffset } from "./prepareCustodyRollOffset";

/**
 * Move a rigid prop on its current grip without publishing a second hold.
 *
 * A twist moves the wrist about a fixed axis. A shift or roll moves the
 * prop against the still wrist by sampling the prepared in-hand offset.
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
      reason: "the regrip needs one holding hand and rigid prop geometry",
      fix: "use a portable rigid prop with a grip site fixed in its own frame",
    });

  if (move.type === "twist")
    return joinHumanParts([
      prepareCustodyAxialTurn(context, held, id, move.angle, {
        start, end, through: motionEnd, motionEnd,
      }),
      prepareHumanPart({
        contacts: [humanCustodyGrip(side, subject, 0, 1)],
        holds: [humanHeldHold(context, held)],
      }),
    ]);
  const displacement: (u: number) => IAutoMovieRigidTransform =
    move.type === "roll"
      ? prepareCustodyRollOffset(context, held, site, start)
      : prepareShift(context, { side, initial, prop, id });
  const final: IAutoMovieRigidTransform = displacement(1);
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
  // A roll that remains on the same round affordance retains its known site.
  // A moving registration to another site has no single site for this hold.
  const retained =
    move.type === "roll" && site.symmetry === "round" && held.site === id
      ? held
      : { ...held, site: undefined, grip: undefined, axialRoll: undefined };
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
            return displacement(progress(ratio));
          },
        },
      ],
      holds: [humanHeldHold(context, retained)],
    },
    { name: `regrip:${side}:${subject}`, start, end, channels: [limb] },
  );
}

interface IShift {
  side: IAutoMovieMotionHumanHeld.IHeld["side"];
  initial: IAutoMovieRigidTransform;
  prop: IAutoMovieMotionHumanProp;
  id: string;
}

/** Bind the translation and turn between two fixed grip registrations. */
function prepareShift(
  context: IAutoMovieMotionHumanActionContext,
  { side, initial, prop, id }: IShift,
): (u: number) => IAutoMovieRigidTransform {
  const socket: IAutoMovieVector3 = HumanHand.prepareOffset(
    context.body, side, "grip",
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
  return (u: number): IAutoMovieRigidTransform => {
    const turn: IAutoMovieQuaternion = rotation(u);
    // Drake's rigid composition gives D * start = sampled offset.
    return {
      position: AutoMovieEngineVector3.subtract(
        position(u),
        AutoMovieEngineQuaternion.rotateVector(turn, initial.position),
      ),
      rotation: turn,
    };
  };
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
