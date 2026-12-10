import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootPivot } from "../foot-support/prepareHumanFootPivot";
import { prepareHumanLegReader } from "../limb-swivel/prepareHumanLegReader";
import { SIDES } from "../reference-frames/SIDES";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import type { IFlightTakeoffPushFoot } from "./IFlightTakeoffPushFoot";
import { JUMP_PUSH_DESCENT } from "./JUMP_PUSH_DESCENT";
import { JUMP_PUSH_HEEL } from "./JUMP_PUSH_HEEL";
import { admitFlightLegKeys } from "./admitFlightLegKeys";
import { flightTakeoffRefusal } from "./flightTakeoffRefusal";
import { isLevelFlightSupport } from "./isLevelFlightSupport";
import { prepareHumanFlightOneFootSupport } from "./prepareHumanFlightOneFootSupport";
import { prepareHumanFlightPushArms } from "./prepareHumanFlightPushArms";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";
import { prepareHumanPostureShort } from "./prepareHumanPostureShort";
import { prepareJumpPath } from "./prepareJumpPath";

/** Adapt the fixed-foot rocker and quintic push from AutoMovie eb9a001c, compose/airborne. */
export function prepareHumanFlightTakeoff<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, feet, velocity, depth = 70, arms = true }: IAutoMovieMotionHumanFlight.ITakeoff<Instant> = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.time);
  const { above, one, within } = AutoMovieMotionHumanRefusal.Bound;
  within("start", start, 0, phases.end, "s");
  within("time", end, start, phases.end, "s", "minimum");
  within("depth", depth, 0, 130, "deg");
  one("feet", feet, ["both", "left", "right"]);
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(
    context,
    feet === "both" ? undefined : [feet],
  );
  above("velocity.y", velocity.y, 0, "m/s");
  // The two-foot quintic lowers from rest. The one-foot course carries the
  // entry's linear velocity into its compression, as a running take-off does
  // over its last step, but neither push turns the body.
  if ((context.beneath?.length ?? 0) !== 0 ||
      (feet === "both" && AutoMovieEngineVector3.length(context.entry.velocity.linear) > 0) ||
      AutoMovieEngineVector3.length(context.entry.velocity.angular) > 0)
    throw flightTakeoffRefusal(
      "base",
      context.entry.base.kind,
      feet === "both"
        ? "the prepared two-foot push needs a still stance beneath its opening"
        : "the prepared one-foot push needs a stance that does not turn beneath its opening",
    );

  if (feet !== "both") {
    const pivot: number = start + (end - start) / 2;
    const other: AutoMovieHumanSide = feet === "left" ? "right" : "left";
    const support: ReturnType<typeof AutoMovieMotionHumanEntry.support> = AutoMovieMotionHumanEntry.support(
      context,
      `${feet}Foot`,
    );
    if (context.entry.feet[other].planted)
      throw flightTakeoffRefusal("feet", feet, "the opposite foot must already be free");
    if (support?.support.kind !== "ground")
      throw flightTakeoffRefusal("base", support?.support.kind, "the bearing foot needs a level ground support");
    return prepareHumanFlightOneFootSupport(context, {
      type: "takeoff",
      start,
      pivot,
      end,
      clockEnd: phases.end,
      side: feet,
      depth,
      heel: JUMP_PUSH_HEEL,
      velocity,
      arms,
      height: support.support.height ?? 0,
    });
  }

  // A countermovement lowers for longer than it propels (`JUMP_PUSH_DESCENT`).
  const descent: number = (end - start) * JUMP_PUSH_DESCENT;
  const propulsion: number = end - start - descent;
  const bottom: number = start + descent;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    start,
  );
  const left: IFlightTakeoffPushFoot = prepareFoot("left");
  const right: IFlightTakeoffPushFoot = prepareFoot("right");
  const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> = prepareHumanPostureShort(body)(
    depth,
  );
  const hips: ReturnType<ReturnType<typeof prepareHipJoints>> = prepareHipJoints(body)(
    entry.root,
    humanPostureHeading(entry),
    entry.joints.hips,
  );
  const drop: number = Math.max(
    short(hips.left, left.flat.ankle),
    short(hips.right, right.flat.ankle),
  );
  if (drop <= 0)
    throw flightTakeoffRefusal("depth", depth, "the depth must lower the hip over both fixed feet");
  const down: IAutoMovieVector3 = { ...entry.root, y: entry.root.y - drop };
  // Raising the ankle with the heel keeps the take-off hip-to-ankle span.
  const gain: number = Math.min(left.lift, right.lift);
  // The derivative's quadratic Bernstein coefficients stay nonnegative up to
  // endpoint velocity 2.5 times the mean speed of the stationary-start
  // quintic, on each axis over its own travel from the crouch. A push with a
  // level velocity, a standing broad jump's, leans the legs only as far as
  // that bound needs: the hips travel ahead of the still feet by the level
  // speed's least course, and the legs keep their standing span from the
  // raised ankles, so the release is that much lower than upright.
  const span: number = Math.min(
    hips.left.y - left.flat.ankle.y,
    hips.right.y - right.flat.ankle.y,
  );
  const level: number = Math.hypot(velocity.x, velocity.z);
  within("velocity", level, 0, (2.5 * span) / propulsion, "m/s");
  const ahead: number = (level * propulsion) / 2.5;
  const rise: number = drop + gain - (span - Math.sqrt(span * span - ahead * ahead));
  within("velocity.y", velocity.y, 0, (2.5 * Math.max(0, rise)) / propulsion, "m/s", "minimum");
  const release: IAutoMovieVector3 = {
    x: entry.root.x + (level === 0 ? 0 : (velocity.x / level) * ahead),
    y: entry.root.y - drop + rise,
    z: entry.root.z + (level === 0 ? 0 : (velocity.z / level) * ahead),
  };
  const lower: (t: number) => IAutoMovieVector3 = prepareJumpPath(
    entry.root,
    ZERO,
    down,
    ZERO,
    descent,
  );
  const push: (t: number) => IAutoMovieVector3 = prepareJumpPath(
    down,
    ZERO,
    release,
    velocity,
    propulsion,
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rate: number = 1 / propulsion;
  const swing: ReturnType<typeof prepareHumanFlightPushArms> = prepareHumanFlightPushArms(
    entry.joints,
    arms,
  );
  function read(t: number): IAutoMovieMotionHumanPosture {
    const pushing: boolean = t >= bottom;
    const weight: number = pushing ? share((t - bottom) * rate) : 0;
    const posture: IAutoMovieMotionHumanPosture = {
      ...entry,
      root: pushing ? push(t - bottom) : lower(t - start),
      joints: swing(weight),
    };
    // The feet leave at `end`: a read past it, as the action's limb seeding
    // samples its whole span, holds no foot on the floor the root has left.
    if (t > end) return { ...posture, limbs: {} };
    return {
      ...posture,
      limbs: {
        leftLeg: left.read(posture, weight),
        rightLeg: right.read(posture, weight),
      },
    };
  }
  admitFlightLegKeys(context, read, [start, bottom, end]);
  const name: string = `flightTakeoff:${start}:${end}`;
  const channels: IAutoMovieMotionHumanPreparedPosture["channels"] = arms
    ? ["root", "leftLeg", "rightLeg", "leftArm", "rightArm"]
    : ["root", "leftLeg", "rightLeg"];
  const carry: IAutoMovieMotionHumanPreparedPosture[] = [];
  if (end < phases.end) {
    // Publish the terminal pose at the half-open join as a base. A successor
    // root track can read this starting value and then take over its channel.
    const launch: IAutoMovieMotionHumanPosture = read(end);
    const shown: IAutoMoviePose = prepareResolveHumanPosture(body)(launch).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...launch.joints,
    };
    for (const joint of shown.joints)
      joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    const lifted: IAutoMovieMotionHumanPosture = {
      ...launch,
      joints,
      limbs: {},
    };
    carry.push({
      type: "posture",
      name: `${name}:released`,
      slot: 0,
      start: end,
      end: phases.end,
      over: false,
      channels,
      driven: channels,
      read: (): IAutoMovieMotionHumanPosture => lifted,
    });
  }
  return prepareHumanPart({
    tracks: [
      {
        type: "posture",
        name,
        slot: 0,
        start,
        end,
        over: true,
        channels,
        driven: channels,
        read,
      },
      { type: "goals", of: name, slot: 0, start, end },
      ...carry,
    ],
    contacts: SIDES.flatMap((side): IAutoMovieMotionHumanContactWindow[] => [
      {
        part: `${side}Foot`,
        kind: "plant",
        start: start / phases.end,
        end: bottom / phases.end,
        support: { kind: "ground" },
      },
      {
        part: `${side}Foot`,
        kind: "pivot",
        socket: "ball",
        start: bottom / phases.end,
        end: end / phases.end,
        support: { kind: "ground" },
      },
    ]),
    events: [{ name: "takeoff", time: end }],
    ends: { kind: "airborne" },
  });

  function prepareFoot(side: AutoMovieHumanSide): IFlightTakeoffPushFoot {
    const support: ReturnType<typeof AutoMovieMotionHumanEntry.support> = AutoMovieMotionHumanEntry.support(
      context,
      `${side}Foot`,
    );
    const flat: IAutoMovieMotionHumanFoot.IPlacement = context.entry.feet[side];
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      flat.ankle,
      AutoMovieEngineQuaternion.rotateVector(flat.rotation, offset),
    );
    if (support?.support.kind !== "ground" || (support.support.height ?? 0) !== 0 ||
        !isLevelFlightSupport({ position: contact, rotation: flat.rotation }) || Math.abs(contact.y) > AutoMovieEngineFilmTolerance.SITE)
      throw flightTakeoffRefusal("base", support?.support.kind, "both feet must start flat on the world floor");
    const heading: number = humanFootHeading(flat.rotation);
    const turn: ReturnType<ReturnType<typeof prepareHumanFootPivot>> = prepareHumanFootPivot(body, side, "ball")(
      contact,
      heading,
    );
    const planted: ReturnType<typeof prepareHumanLegReader> = prepareHumanLegReader(
      body,
      side,
      flat.rotation,
      true,
    );
    return {
      flat,
      lift: turn(-JUMP_PUSH_HEEL).ankle.y - flat.ankle.y,
      read: (posture: IAutoMovieMotionHumanPosture, weight: number): ReturnType<typeof planted> => {
        const placed: IAutoMovieMotionHumanFoot.IPlacement = weight === 0
          ? flat
          : turn(-JUMP_PUSH_HEEL * weight);
        return {
          ...planted(posture, placed.ankle, placed.rotation, true),
          contact: offset,
          reach: "exact",
        };
      },
    };
  }
}
