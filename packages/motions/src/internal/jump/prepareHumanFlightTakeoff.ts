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
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanGroundFrame } from "../floor-contact-audit/prepareHumanGroundFrame";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanGroundClearance } from "../law/prepareHumanGroundClearance";
import { prepareHumanFootPivot } from "../foot-support/prepareHumanFootPivot";
import { prepareHumanLegReader } from "../limb-swivel/prepareHumanLegReader";
import { SIDES } from "../reference-frames/SIDES";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import type { IFlightTakeoffPushFoot } from "./IFlightTakeoffPushFoot";
import { JUMP_PUSH_DESCENT } from "./JUMP_PUSH_DESCENT";
import { JUMP_PUSH_HEEL } from "./JUMP_PUSH_HEEL";
import { JUMP_PUSH_SPEED_LIMIT } from "./JUMP_PUSH_SPEED_LIMIT";
import { admitFlightLegKeys } from "./admitFlightLegKeys";
import { flightTakeoffRefusal } from "./flightTakeoffRefusal";
import { isLevelFlightSupport } from "./isLevelFlightSupport";
import { prepareHumanFlightOneFootSupport } from "./prepareHumanFlightOneFootSupport";
import { prepareHumanFlightPushArms } from "./prepareHumanFlightPushArms";
import { prepareHumanFootOffset } from "./prepareHumanFootOffset";
import { prepareHumanPostureShort } from "./prepareHumanPostureShort";
import { prepareJumpPath } from "./prepareJumpPath";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Adapt the fixed-foot rocker and quintic push from AutoMovie eb9a001c, compose/airborne. */
export function prepareHumanFlightTakeoff<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, feet, velocity, depth = 70, arms = true }: IAutoMovieMotionHumanFlight.ITakeoff<Instant> = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.time);
  const { above, one, within } = HumanMotionBound;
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
  // over its last step, but neither push turns the body. Each push poses the
  // body from its entry stance, so no part carries it beneath. A residual
  // rate that would move the root less than the film's refinement over the
  // push (`AutoMovieEngineFilmTolerance`), such as a settled stand's or a
  // landing's round-off, is rest.
  const pushKind: string = feet === "both" ? "two-foot" : "one-foot";
  const beneath: number = context.beneath?.length ?? 0;
  if (beneath !== 0)
    throw createHumanMotionAbort({
      kind: "base",
      axis: "beneath",
      value: beneath,
      feasible: { kind: "range", minimum: 0, maximum: 0, unit: "" },
      reason: `the prepared ${pushKind} push poses the body from its entry stance, but ${beneath} part${beneath === 1 ? "" : "s"} carry it beneath`,
      fix: "lay the take-off on the act's own base, with no part beneath it",
    });
  const linear: number = AutoMovieEngineVector3.length(context.entry.velocity.linear);
  const drift: number = AutoMovieEngineFilmTolerance.REFINEMENT / (end - start);
  if (feet === "both" && linear > drift)
    throw createHumanMotionAbort({
      kind: "base",
      axis: "entry.velocity.linear",
      value: linear,
      feasible: { kind: "range", minimum: 0, maximum: drift, unit: "m/s" },
      reason: `the prepared two-foot push lowers from rest, but the entry moves the root at ${linear.toFixed(4)} m/s, past the ${drift.toFixed(4)} m/s that stays within ${1000 * AutoMovieEngineFilmTolerance.REFINEMENT} mm over the push`,
      fix: "enter the push from a still stance, or take off from the run on one foot",
    });
  const angular: number = AutoMovieEngineVector3.length(context.entry.velocity.angular);
  const turn: number =
    (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180 / (end - start);
  if (angular > turn)
    throw createHumanMotionAbort({
      kind: "base",
      axis: "entry.velocity.angular",
      value: angular,
      feasible: { kind: "range", minimum: 0, maximum: turn, unit: "rad/s" },
      reason: `the prepared ${pushKind} push turns no body, but the entry turns the root at ${angular.toFixed(4)} rad/s, past the ${turn.toFixed(4)} rad/s that stays within ${AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE} degrees over the push`,
      fix: "enter the push from a stance that has stopped turning",
    });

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
  const shorten: ReturnType<typeof prepareHumanPostureShort> =
    prepareHumanPostureShort(body);
  const hips: ReturnType<ReturnType<typeof prepareHipJoints>> = prepareHipJoints(body)(
    entry.root,
    humanPostureHeading(entry),
    entry.joints.hips,
  );
  const preferred: ReturnType<typeof shorten> = shorten(depth);
  const drop: number = Math.max(
    preferred(hips.left, left.flat.ankle),
    preferred(hips.right, right.flat.ankle),
  );
  if (drop <= 0)
    throw flightTakeoffRefusal("depth", depth, "the depth must lower the hip over both fixed feet");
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
  within("velocity", level, 0, (JUMP_PUSH_SPEED_LIMIT * span) / propulsion, "m/s");
  const ahead: number = (level * propulsion) / JUMP_PUSH_SPEED_LIMIT;
  const raised: number = gain - (span - Math.sqrt(span * span - ahead * ahead));
  const required: number = (velocity.y * propulsion) / JUMP_PUSH_SPEED_LIMIT - raised;
  let lowered: number = drop;
  if (required > drop) {
    const deepest: ReturnType<typeof shorten> | undefined =
      props.depth === undefined ? shorten(130) : undefined;
    const capacity: number = deepest === undefined
      ? drop
      : Math.min(deepest(hips.left, left.flat.ankle), deepest(hips.right, right.flat.ankle));
    within(
      "velocity.y", velocity.y, 0,
      (JUMP_PUSH_SPEED_LIMIT * Math.max(0, capacity + raised)) / propulsion, "m/s", "minimum",
    );
    // The unauthored crouch may accommodate the push's necessary travel.
    if (deepest !== undefined) lowered = required;
  }
  const down: IAutoMovieVector3 = { ...entry.root, y: entry.root.y - lowered };
  const release: IAutoMovieVector3 = {
    x: entry.root.x + (level === 0 ? 0 : (velocity.x / level) * ahead),
    y: entry.root.y + raised,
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
        support: (side === "left" ? left : right).support,
      },
      {
        part: `${side}Foot`,
        kind: "pivot",
        socket: "ball",
        start: bottom / phases.end,
        end: end / phases.end,
        support: (side === "left" ? left : right).support,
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
    // The push leaves whatever level ground the foot bears on, a platform as
    // the floor: its stated height, or its level frame, under the ball.
    const bearing: IAutoMovieMotionHumanContactWindow.ISupport | undefined = support?.support;
    if (bearing?.kind !== "ground")
      throw flightTakeoffRefusal("base", bearing?.kind, "both feet must start flat on a level ground support");
    const plane: IAutoMovieRigidTransform = prepareHumanGroundFrame(bearing);
    if (!isLevelFlightSupport(plane) || !isLevelFlightSupport({ position: contact, rotation: flat.rotation }) ||
        Math.abs(prepareHumanGroundClearance(plane)(contact)) > AutoMovieEngineFilmTolerance.SITE)
      throw flightTakeoffRefusal("base", bearing.kind, "both feet must start flat on the level ground support they bear on");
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
      support: bearing,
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
