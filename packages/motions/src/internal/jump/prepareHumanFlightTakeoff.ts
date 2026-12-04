import { AutoMovieEngineFilmTolerance, AutoMovieEngineMotionSampling, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanFlight, IAutoMovieMotionHumanFoot, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanPreparedPosture, IAutoMoviePose, IAutoMovieVector3 } from "@automovie/interface";
import { prepareJumpPath } from "./prepareJumpPath";
import { JUMP_PUSH_HEEL } from "./JUMP_PUSH_HEEL";
import { prepareHumanLegReader } from "../../compose/internal/prepareHumanLegReader";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { prepareHumanFlightOneFootSupport } from "./prepareHumanFlightOneFootSupport";
import { prepareHumanFlightPushArms } from "./prepareHumanFlightPushArms";
import { admitFlightLegKeys } from "./admitFlightLegKeys";
import { isLevelFlightSupport } from "./isLevelFlightSupport";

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
  if (feet === "both" && (velocity.x !== 0 || velocity.z !== 0))
    throw takeoffRefusal("velocity", velocity, "the prepared two-foot push is vertical");
  above("velocity.y", velocity.y, 0, "m/s");
  if ((context.beneath?.length ?? 0) !== 0 ||
      AutoMovieEngineVector3.length(context.entry.velocity.linear) > 0 ||
      AutoMovieEngineVector3.length(context.entry.velocity.angular) > 0)
    throw takeoffRefusal("base", context.entry.base.kind, "the prepared push needs a still stance beneath its opening");

  const half: number = (end - start) / 2;
  const bottom: number = start + half;
  if (feet !== "both") {
    if (!Number.isFinite(velocity.x) || !Number.isFinite(velocity.z))
      throw takeoffRefusal("velocity", velocity, "the horizontal push velocity must be finite");
    const other: AutoMovieHumanSide = feet === "left" ? "right" : "left";
    const support = AutoMovieMotionHumanEntry.support(context, `${feet}Foot`);
    if (context.entry.feet[other].planted)
      throw takeoffRefusal("feet", feet, "the opposite foot must already be free");
    if (support?.support.kind !== "ground")
      throw takeoffRefusal("base", support?.support.kind, "the bearing foot needs a level ground support");
    return prepareHumanFlightOneFootSupport(context, {
      type: "takeoff",
      start,
      pivot: bottom,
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

  const { body }: IAutoMovieMotionHumanActionContext = context;
  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    start,
  );
  const left: IPushFoot = prepareFoot("left");
  const right: IPushFoot = prepareFoot("right");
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
  if (!(drop > 0))
    throw takeoffRefusal("depth", depth, "the depth must lower the hip over both fixed feet");
  const down: IAutoMovieVector3 = { ...entry.root, y: entry.root.y - drop };
  // Raising the ankle with the heel keeps the take-off hip-to-ankle span.
  const gain: number = Math.min(left.lift, right.lift);
  const release: IAutoMovieVector3 = {
    ...entry.root,
    y: entry.root.y + gain,
  };
  // The derivative's quadratic Bernstein coefficients stay nonnegative up to
  // endpoint velocity 2.5 times the mean speed of the stationary-start quintic.
  within(
    "velocity.y",
    velocity.y,
    0,
    (2.5 * (drop + gain)) / half,
    "m/s",
    "minimum",
  );
  const lower: (t: number) => IAutoMovieVector3 = prepareJumpPath(
    entry.root,
    ZERO,
    down,
    ZERO,
    half,
  );
  const push: (t: number) => IAutoMovieVector3 = prepareJumpPath(
    down,
    ZERO,
    release,
    velocity,
    half,
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rate: number = 1 / half;
  const swing: ReturnType<typeof prepareHumanFlightPushArms> = prepareHumanFlightPushArms(
    entry.joints,
    arms,
  );
  const read = (t: number): IAutoMovieMotionHumanPosture => {
    const pushing: boolean = t >= bottom;
    const weight: number = pushing ? share((t - bottom) * rate) : 0;
    const posture: IAutoMovieMotionHumanPosture = {
      ...entry,
      root: pushing ? push(t - bottom) : lower(t - start),
      joints: swing(weight),
    };
    return {
      ...posture,
      limbs: {
        leftLeg: left.read(posture, weight),
        rightLeg: right.read(posture, weight),
      },
    };
  };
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
    const shown: IAutoMoviePose = prepareResolveHumanPosture(body)(
      launch,
    ).pose;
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

  function prepareFoot(side: AutoMovieHumanSide): IPushFoot {
    const support = AutoMovieMotionHumanEntry.support(context, `${side}Foot`);
    const flat: IAutoMovieMotionHumanFoot.IPlacement = context.entry.feet[side];
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      flat.ankle,
      AutoMovieEngineQuaternion.rotateVector(flat.rotation, offset),
    );
    if (support?.support.kind !== "ground" || (support.support.height ?? 0) !== 0 ||
        !isLevelFlightSupport({ position: contact, rotation: flat.rotation }) || Math.abs(contact.y) > AutoMovieEngineFilmTolerance.SITE)
      throw takeoffRefusal("base", support?.support.kind, "both feet must start flat on the world floor");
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

interface IPushFoot {
  flat: IAutoMovieMotionHumanFoot.IPlacement;
  lift: number;
  read: (posture: IAutoMovieMotionHumanPosture, weight: number) => ReturnType<ReturnType<typeof prepareHumanLegReader>>;
}

function takeoffRefusal(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: axis === "base" ? "base" : "parameter",
    axis,
    value,
    reason,
    fix: "stage the requested still ground support and author a reachable push",
  });
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
