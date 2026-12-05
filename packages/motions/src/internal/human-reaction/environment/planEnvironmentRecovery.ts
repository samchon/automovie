import { AutoMovieEnginePhysics, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanEnvironmentRecovery,
  IAutoMovieMotionHumanEnvironmentRecoverySlip,
  IAutoMovieMotionHumanEnvironmentRecoveryTrip,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanSupportFrame,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { prepareHumanFootSockets } from "../../foot-support/prepareHumanFootSockets";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { environmentRailCatch } from "./environmentRailCatch";
import type { IEnvironmentRecoveryCue } from "./environment-recovery-cue/IEnvironmentRecoveryCue";
import { readEnvironmentTripCue } from "./environment-recovery-cue/readEnvironmentTripCue";
import { readEnvironmentSlipCue } from "./environment-recovery-cue/readEnvironmentSlipCue";
import {
  refuseEnvironmentRecoveryCue,
} from "./environment-recovery-cue/refuseEnvironmentRecoveryCue";
import { PERTURB_ACTION_ACCEPTS } from "../contact-response/perturb/PERTURB_ACTION_ACCEPTS";
import { preparePerturb } from "../contact-response/perturb/preparePerturb";
import { contact as humanSupportFrameContact } from "../../carrier-support/human-support-frame/contact";
import { prepareAt as humanSupportFramePrepareAt } from "../../carrier-support/human-support-frame/prepareAt";
import { required as humanLoadRequired } from "../../assisted-transitions/human-load/required";

/**
 * Cut a walk at a staged trip or slip and resolve the lost support. The cue is
 * measured on the displayed entry before anything is published: a trip needs
 * the swinging foot's toe at the named obstruction and moving forward, a slip a
 * bearing foot whose required friction (`HumanLoad`), read relative to its
 * support's motion, exceeds the staged coefficient. The lost foot is released
 * and the response is the perturbation law (`perturb`) under a body-scaled
 * impulse along the trip or slide, or a braced catch on a named rail
 * (`environmentRailCatch`). The plan starts at the cut with the events
 * `<kind>:<source>` and `supportLost`, the lost foot's contact ends by
 * `RELEASE`, and a slipping sole glides over it.
 * Parameter context: The walk's cut and the named cause.
 * Returns: The response on the same film clock, starting at the support loss.
 * When the entry is not a walk, the cue is not met at
 * this cut, or the outcome is incompatible.
 */
export function planEnvironmentRecovery(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanEnvironmentRecovery.IParams>,
): IAutoMovieMotionHumanPrepared {
  const asked: IAutoMovieMotionHumanEnvironmentRecovery.IParams =
    context.params;
  const side: AutoMovieHumanSide = asked.foot;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const part: IAutoMovieMotionHumanSupport.Part =
    side === "left" ? "leftFoot" : "rightFoot";
  const entry: IAutoMovieMotionHumanEntryState = context.entry;
  const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
  if (entry.from?.family !== "walk" && entry.from?.name !== "walk")
    throw refuseEnvironmentRecoveryCue(
      "cut",
      asked.kind,
      "the named hazard interrupts an authored walk",
    );
  if (!entry.feet[other].planted)
    throw refuseEnvironmentRecoveryCue(
      "foot",
      side,
      "the remaining foot has no bearing phase at this cue",
    );

  const cue: IEnvironmentRecoveryCue =
    asked.kind === "trip" ? trip(context, asked) : slip(context, asked);
  const released: IAutoMovieMotionHumanEntryState = {
    ...entry,
    feet:
      side === "left"
        ? { ...entry.feet, left: { ...foot, planted: false } }
        : { ...entry.feet, right: { ...foot, planted: false } },
    supports: entry.supports.filter(
      (window: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        window.part !== part,
    ),
  };
  const local: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanEnvironmentRecovery.IParams> =
    { ...context, entry: released };
  const body: IAutoMovieMotionHumanBody = context.body;
  let reacted: IAutoMovieMotionHumanPrepared;
  if (asked.outcome === "rail") {
    if (asked.rail === undefined)
      throw refuseEnvironmentRecoveryCue(
        "rail",
        null,
        "a braced recovery needs a named rail",
      );
    const braced: IAutoMovieMotionHumanActionPlan =
      environmentRailCatch(local, asked.rail, side, cue.direction);
    reacted = {
      ...prepareHumanPlan(planHumanAction(braced, local)),
      end: braced.end,
      interrupts: {},
      ...(braced.contact === undefined ? {} : { decisive: braced.contact }),
    };
  } else {
    if (asked.rail !== undefined)
      throw refuseEnvironmentRecoveryCue(
        "rail",
        asked.rail.point,
        "a rail belongs to the rail-supported outcome",
      );
    const impact: IAutoMovieMotionHumanImpulse = {
      kind: "impulse",
      subject: context.subject,
      at: { type: "bone", bone: part, point: { x: 0, y: 0, z: 0 } },
      time: context.offset,
      impulse: AutoMovieEngineVector3.scale(
        cue.direction,
        body.massModel.mass * cue.severity,
      ),
    };
    reacted = preparePerturb({
      ...local,
      params: { outcome: asked.outcome ?? "auto" },
      forces: (start: number, end: number): IAutoMovieMotionHumanForce[] => [
        ...(context.forces?.(start, end) ?? []),
        impact,
      ],
    });
  }

  // The lost foot's contact ends within the release, and a slipping sole
  // glides along the slide over it.
  const release: number = Math.min(RELEASE, reacted.end * 0.25);
  const ratio: number = release / reacted.end;
  const glide: number =
    asked.kind === "slip" ? GLIDE * body.measure.footLength : 0;
  const slid: (t: number, goal: IAutoMovieHumanLimbGoal) => IAutoMovieHumanLimbGoal =
    prepareSlide(cue.direction, glide, release);
  const { physical: _physical, ...response } = reacted;
  return {
    ...response,
    accepts: PERTURB_ACTION_ACCEPTS,
    interrupts: {},
    ...(asked.outcome === "fall" ? { ends: { kind: "lying" as const } } : {}),
    events: [
      { name: `${asked.kind}:${cue.source}`, time: 0 },
      { name: "supportLost", time: 0 },
      ...reacted.events,
    ],
    contacts: reacted.contacts.flatMap(
      (
        window: IAutoMovieMotionHumanPreparedContact,
      ): IAutoMovieMotionHumanPreparedContact[] => {
        if (window.part !== part || window.start >= ratio) return [window];
        return window.end <= ratio ? [] : [{ ...window, start: ratio }];
      },
    ),
    tracks: reacted.tracks.map((track): IAutoMovieMotionHumanPreparedTrack => {
      if (track.type !== "posture") return track;
      const { prepareRead, ...sliding } = track;
      return {
        ...sliding,
        read: prepareReleased(track.read),
        ...(prepareRead === undefined ? {} : { prepareRead: (channels) => prepareReleased(prepareRead(channels)) }),
      };
    }),
    yields: [],
  };

  function prepareReleased(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const pose: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      const goal: IAutoMovieHumanLimbGoal | undefined =
        side === "left" ? pose.limbs.leftLeg : pose.limbs.rightLeg;
      if (goal === undefined || t < 0 || t >= release) return pose;
      return {
        ...pose,
        limbs:
          side === "left"
            ? { ...pose.limbs, leftLeg: slid(t, goal) }
            : { ...pose.limbs, rightLeg: slid(t, goal) },
      };
    };
  }
}

/**
 * Prepare the lost foot's glide over its release.
 * Parameter direction: The slide's direction.
 * Parameter glide: The glide's length, metres.
 * Parameter release: The release's seconds.
 * Returns: The reader of the lost leg's goal, unplanted and glided, by a second
 * within the release and the leg's goal.
 */
function prepareSlide(
  direction: IAutoMovieVector3,
  glide: number,
  release: number,
): (t: number, goal: IAutoMovieHumanLimbGoal) => IAutoMovieHumanLimbGoal {
  return (t: number, goal: IAutoMovieHumanLimbGoal): IAutoMovieHumanLimbGoal => ({
    ...goal,
    planted: false,
    point: AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineVector3.scale(
        direction,
        glide * Math.sin((Math.PI * t) / release),
      ),
    ),
  });
}

/**
 * The longest interval over which the lost foot is released, seconds
 * (provisional).
 */
const RELEASE: number = 0.14;

/**
 * How far a slipping sole glides before release, foot lengths (provisional).
 */
const GLIDE: number = 0.09;

/**
 * Admit a trip: the swinging toe at the obstruction and moving forward.
 */
function trip(
  context: IAutoMovieMotionHumanActionContext,
  asked: IAutoMovieMotionHumanEnvironmentRecoveryTrip,
): IEnvironmentRecoveryCue {
  const foot: IAutoMovieMotionHumanEntryState.IFoot =
    context.entry.feet[asked.foot];
  const reader: IAutoMovieMotionHumanPropReader = context.prop(asked.obstacle);
  const pose: IAutoMovieRigidTransform = reader.frame(context.offset);
  if (
    foot.planted ||
    reader.prop.fixed !== true ||
    reader.prop.motion !== undefined ||
    reader.prop.hasArticulations === true ||
    !reader.prop.shapes?.length
  )
    throw refuseEnvironmentRecoveryCue(
      "obstacle",
      asked.obstacle,
      "the swinging foot needs a fixed shaped obstruction",
    );
  const sockets: ReturnType<ReturnType<typeof prepareHumanFootSockets>> =
    prepareHumanFootSockets(
      context.body,
      asked.foot,
    )(preparePoseBones(context.body)(context.entry.pose));
  const ball: IAutoMovieVector3 = sockets[1]!.point;
  const toe: IAutoMovieVector3 = sockets[2]!.point;
  const nearest: number = Math.min(
    ...reader.prop.shapes.map(
      (shape: IAutoMoviePhysicalShape): number =>
        AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape)(pose, ball, toe)
          .distance,
    ),
  );
  const heading: IAutoMovieVector3 = humanFrameForward(
    context.entry.posture.yaw,
  );
  return readEnvironmentTripCue(
    asked.obstacle,
    nearest,
    foot.velocity.x * heading.x + foot.velocity.z * heading.z,
    context.entry.posture.yaw,
  );
}

/**
 * Admit a slip: a bearing foot whose required friction exceeds the coefficient.
 */
function slip(
  context: IAutoMovieMotionHumanActionContext,
  asked: IAutoMovieMotionHumanEnvironmentRecoverySlip,
): IEnvironmentRecoveryCue {
  const entry: IAutoMovieMotionHumanEntryState = context.entry;
  const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[asked.foot];
  const surface: IAutoMovieMotionHumanContactWindow.ISupport =
    humanSupportFrameContact(
      context,
      asked.foot === "left" ? "leftFoot" : "rightFoot",
    );
  if (
    !foot.planted ||
    asked.coefficient < 0 ||
    (asked.support === undefined
      ? surface.kind !== "ground"
      : surface.kind !== "prop" || surface.subject !== asked.support)
  )
    throw refuseEnvironmentRecoveryCue(
      "support",
      asked.support ?? "floor",
      "the selected foot does not bear on the supplied surface with a feasible coefficient",
    );

  // Friction answers the load relative to the support, so a moving deck's
  // own acceleration is taken out first.
  const carrier: IAutoMovieMotionHumanSupportFrame.IFrame =
    humanSupportFramePrepareAt(context, surface)(context.offset);
  const relative: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    entry.acceleration,
    carrier.acceleration,
  );
  return readEnvironmentSlipCue(
    asked.support ?? "floor",
    relative,
    AutoMovieEngineVector3.subtract(foot.velocity, carrier.velocity),
    asked.coefficient,
    humanLoadRequired(relative),
    entry.posture.yaw,
  );
}
