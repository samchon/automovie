import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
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
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { jumpPath } from "../../compose/airborne/jumpPath";
import { jumpPush } from "../../compose/airborne/jumpPush";
import { prepareHumanLegGoal } from "../../compose/internal/prepareHumanLegGoal";
import { prepareHumanLegReader } from "../../compose/internal/prepareHumanLegReader";
import { prepareStandRoot } from "../../compose/locomotion/prepareStandRoot";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFindPreparedSegment } from "../../perform/internal/prepareFindPreparedSegment";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import {
  prepareAdmitHumanLimbReach,
} from "../../posture/internal/prepareAdmitHumanLimbReach";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { AutoMovieMotionHumanEntry } from "../AutoMovieMotionHumanEntry";
import { prepareHumanBeneath } from "./prepareHumanBeneath";
import { prepareHumanFlightOneFootSupport } from "./prepareHumanFlightOneFootSupport";
import { prepareHumanFlightPushArms } from "./prepareHumanFlightPushArms";

export namespace prepareHumanFlightTakeoffLanding {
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
        heel: jumpPush.JUMP_PUSH_HEEL,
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
    const lower: (t: number) => IAutoMovieVector3 = jumpPath.prepareJumpPath(
      entry.root,
      ZERO,
      down,
      ZERO,
      half,
    );
    const push: (t: number) => IAutoMovieVector3 = jumpPath.prepareJumpPath(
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
    admitLegKeys(context, read, [start, bottom, end]);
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
          !level({ position: contact, rotation: flat.rotation }) || Math.abs(contact.y) > AutoMovieEngineFilmTolerance.SITE)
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
        lift: turn(-jumpPush.JUMP_PUSH_HEEL).ankle.y - flat.ankle.y,
        read: (posture: IAutoMovieMotionHumanPosture, weight: number): ReturnType<typeof planted> => {
          const placed: IAutoMovieMotionHumanFoot.IPlacement = weight === 0
            ? flat
            : turn(-jumpPush.JUMP_PUSH_HEEL * weight);
          return {
            ...planted(posture, placed.ankle, placed.rotation, true),
            contact: offset,
            reach: "exact",
          };
        },
      };
    }
  }

  /** Read the displayed touchdown and place a level landing on its bearing feet. */
  export function prepareHumanFlightLanding<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ILand<Instant>,
    plane: number = 0,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, feet, target }: IAutoMovieMotionHumanFlight.ILand<Instant> = props;
    const start: number = phases.time(props.time);
    const end: number = phases.time(props.end);
    AutoMovieMotionHumanRefusal.Bound.within("time", start, 0, phases.end, "s");
    AutoMovieMotionHumanRefusal.Bound.within(
      "end",
      end,
      start,
      phases.end,
      "s",
      "minimum",
    );
    if (feet === "left" || feet === "right") {
      const other: AutoMovieHumanSide = feet === "left" ? "right" : "left";
      const site = target?.[feet];
      if (target?.[other] !== undefined || (site !== undefined && site.type !== "world"))
        throw landRefusal("target", target, "only the landing sole can have a fixed world target");
      return prepareHumanFlightOneFootSupport(context, {
        type: "landing",
        start,
        end,
        clockEnd: phases.end,
        side: feet,
        height: site?.transform.position.y ?? plane,
        ...(site === undefined ? {} : { target: site.transform }),
        ...(props.depth === undefined ? {} : { depth: props.depth }),
      });
    }
    AutoMovieMotionHumanRefusal.Bound.one("feet", feet, ["both"]);
    const { posture, speed } = touchdown(context, start);
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const bones: IAutoMovieResolvedBones = preparePoseBones(body, ["leftFoot", "rightFoot"])(
      prepareAssembleHumanPosture(body)(posture).pose,
    );
    const left: IFoot = foot("left");
    const right: IFoot = foot("right");
    if (Math.abs(left.height - right.height) > AutoMovieEngineFilmTolerance.SITE)
      throw landRefusal("target", left.height - right.height, "both soles must touch the same level plane");
    return prepareFlightLandingPart(context, {
      start,
      end,
      clockEnd: phases.end,
      posture,
      speed,
      feet: { left, right },
      ...(props.depth === undefined ? {} : { depth: props.depth }),
    });

    function foot(side: AutoMovieHumanSide): IFoot {
      const bone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
      const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "sole")();
      const shown: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        bone.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, offset),
      );
      const site = target?.[side];
      if (site !== undefined && site.type !== "world")
        throw landRefusal("target", site, `the ${side} sole needs a fixed world target`);
      const frame: IAutoMovieRigidTransform = site === undefined
        ? { position: { ...shown, y: plane }, rotation: bone.worldRotation }
        : site.transform;
      if (!level(frame) || AutoMovieEngineVector3.distance(shown, frame.position) > AutoMovieEngineFilmTolerance.SITE)
        throw landRefusal("target", frame.position, `the displayed ${side} sole must arrive on a level world target`);
      return {
        ankle: AutoMovieEngineVector3.subtract(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
        ),
        rotation: frame.rotation,
        height: frame.position.y,
      };
    }
  }

  /** Adapt the existing swing's cubic landing absorption and minimum-jerk rise. */
  export function prepareFlightLandingPart(
    context: IAutoMovieMotionHumanActionContext,
    landing: ILanding,
  ): IAutoMovieMotionHumanPreparedPart {
    const { start, end, clockEnd, posture, speed, feet, depth }: ILanding = landing;
    const { body }: IAutoMovieMotionHumanActionContext = context;
    if (depth !== undefined) AutoMovieMotionHumanRefusal.Bound.within("depth", depth, 0, 130, "deg");
    AutoMovieMotionHumanRefusal.Bound.least("speed", speed, 0, "m/s");
    const standing: IAutoMovieVector3 = prepareStandRoot(body)(
      { left: feet.left.ankle, right: feet.right.ankle },
      posture.yaw,
    );
    const hip: ReturnType<ReturnType<typeof prepareHipJoints>> = prepareHipJoints(body)(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    let sink: number;
    if (depth === undefined) {
      // jumpLanding's ordinary absorption sits 0.12 hip heights below stance.
      sink = speed === 0 ? 0 : posture.root.y - standing.y + 0.12 * body.measure.hipHeight;
    } else {
      const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> = prepareHumanPostureShort(body)(
        depth,
      );
      sink = Math.max(short(hip.left, feet.left.ankle), short(hip.right, feet.right.ankle));
    }
    if (speed > 0 && sink <= 0)
      throw landRefusal("depth", depth ?? sink, "the descent needs positive room to absorb touchdown");
    if (sink < 0) throw landRefusal("depth", depth, "touchdown is already deeper than the requested knee flexion");
    const compression: number = speed === 0
      ? sink === 0
        ? 0
        : (end - start) / 2
      : (3 * sink) / speed;
    const lowest: number = start + compression;
    AutoMovieMotionHumanRefusal.Bound.above("end", end, lowest, "s");
    const ascentRate: number = 1 / (end - lowest);
    const compressionRate: number = compression === 0 ? 0 : 1 / compression;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const down: IAutoMovieVector3 = {
      ...posture.root,
      y: posture.root.y - sink,
    };
    const rise: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      standing,
      down,
    );
    const left: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
      body,
      "left",
      feet.left,
      true,
    );
    const right: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
      body,
      "right",
      feet.right,
      true,
    );
    const heading: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
      AutoMovieEngineQuaternion.prepareSlerp(
        humanPostureHeading(posture),
        humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
      );
    const read = (t: number): IAutoMovieMotionHumanPosture => {
      const ascending: boolean = t >= lowest;
      const up: number = ascending ? share((t - lowest) * ascentRate) : 0;
      const u: number = ascending ? 1 : (t - start) * compressionRate;
      const drop: number = speed === 0 ? share(u) : 1 - (1 - u) ** 3;
      const posed: IAutoMovieMotionHumanPosture = {
        ...posture,
        ...humanPostureHeadingAngles(heading(up)),
        root: ascending
          ? AutoMovieEngineVector3.addScaled(down, rise, up)
          : { ...posture.root, y: posture.root.y - sink * drop },
      };
      return {
        ...posed,
        limbs: { leftLeg: left(posed), rightLeg: right(posed) },
      };
    };
    admitLegKeys(context, read, [start, lowest, end]);
    const name: string = `flightLanding:${start}:${end}`;
    const channels: IAutoMovieMotionHumanPreparedPosture["channels"] = [
      "root",
      "leftLeg",
      "rightLeg",
    ];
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
      ],
      events: [
        { name: "touchdown", time: start },
        { name: "stood", time: end },
      ],
      contacts: (["left", "right"] as const).map((side) => ({
        part: `${side}Foot`,
        kind: "plant",
        start: start / clockEnd,
        end: end / clockEnd,
        support: { kind: "ground", height: feet[side].height },
      })),
      ends: { kind: "standing" },
    });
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

  interface IFoot extends IAutoMovieMotionHumanFoot.IPlacement {
    height: number;
  }

  interface ILanding {
    start: number;
    end: number;
    clockEnd: number;
    posture: IAutoMovieMotionHumanPosture;
    speed: number;
    feet: Readonly<Record<AutoMovieHumanSide, IFoot>>;
    depth?: number;
  }

  /** Admit the fixed support geometry at the root path's phase boundaries. */
  function admitLegKeys(
    context: IAutoMovieMotionHumanActionContext,
    read: (t: number) => IAutoMovieMotionHumanPosture,
    times: readonly number[],
  ): void {
    const { body }: IAutoMovieMotionHumanActionContext = context;
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
      body,
    );
    const admitLeft: ReturnType<typeof prepareAdmitHumanLimbReach> = prepareAdmitHumanLimbReach(
      body,
      "leftLeg",
    );
    const admitRight: ReturnType<typeof prepareAdmitHumanLimbReach> = prepareAdmitHumanLimbReach(
      body,
      "rightLeg",
    );
    for (const time of times) {
      const key: IAutoMovieMotionHumanPosture = read(time);
      const pose: IAutoMoviePose = assemble({ ...key, limbs: {} }).pose;
      admitLeft(pose, { ...key.limbs.leftLeg!, reach: "exact" });
      admitRight(pose, { ...key.limbs.rightLeg!, reach: "exact" });
    }
  }

  interface ITouchdown {
    posture: IAutoMovieMotionHumanPosture;
    speed: number;
  }

  /** Recover a keyed arc's incoming root and vertical tangent at its last key. */
  function touchdown(context: IAutoMovieMotionHumanActionContext, time: number): ITouchdown {
    const parts: readonly IAutoMovieMotionHumanPreparedPart[] = context.beneath ?? [];
    const beneath: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanBeneath(
      context,
    );
    for (let i: number = parts.length - 1; i >= 0; --i) {
      const part: IAutoMovieMotionHumanPreparedPart = parts[i]!;
      for (let k: number = part.tracks.length - 1; k >= 0; --k) {
        const track: IAutoMovieMotionHumanPreparedTrack = part.tracks[k]!;
        if (track.start >= time || track.end < time) continue;
        if (track.type === "posture" && track.channels.includes("root"))
          throw landRefusal("time", time, "the incoming posture has no keyed root tangent");
        if (track.type !== "root") continue;
        const { position, rotation } = track;
        const arc: boolean = part.ends === undefined && position.times.length === 2 && position.degree === 3 &&
          position.coefficients[2] === 0 && position.coefficients[3] === 0 &&
          position.coefficients[6] === -AutoMovieEngineGravity.STANDARD / 2 && position.coefficients[7] === 0 &&
          position.coefficients[10] === 0 && position.coefficients[11] === 0;
        if (part.ends?.kind !== "airborne" && !arc)
          throw landRefusal("base", part.ends?.kind, "the incoming root track must belong to an airborne part");
        const segment: number = prepareFindPreparedSegment(position)(time);
        // At an interior key, the preceding polynomial supplies the incoming rate.
        const incoming: number = position.times[segment] === time && segment > 0
          ? segment - 1
          : segment;
        const elapsed: number = Math.max(
          0,
          Math.min(time, position.times[position.times.length - 1]!) - position.times[incoming]!,
        );
        const first: number = (incoming * 3 + 1) * (position.degree + 1);
        let rate: number = 0;
        for (let degree: number = position.degree; degree > 0; --degree)
          rate = rate * elapsed + degree * position.coefficients[first + degree]!;
        return {
          posture: {
            ...beneath(track.end === time ? Math.max(track.start, time - 2 * Number.EPSILON * Math.abs(time)) : time),
            ...humanPostureHeadingAngles(prepareReadPreparedRotation(rotation)(time)),
            root: prepareReadPreparedVector(position)(time),
          },
          speed: -rate,
        };
      }
    }
    if (context.entry.base.kind === "airborne" && time === context.entry.time - context.offset)
      return { posture: beneath(time), speed: -context.entry.velocity.linear.y };
    throw landRefusal(
      "base",
      context.entry.base.kind,
      "touchdown needs an airborne entry or an incoming keyed flight",
    );
  }

  function level(frame: IAutoMovieRigidTransform): boolean {
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      { x: 0, y: 1, z: 0 },
    );
    return up.y >= Math.cos((AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180);
  }

  function landRefusal(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: axis === "base" ? "base" : "reach",
      axis,
      value,
      reason,
      fix: "stage a keyed approach and a simultaneous landing onto level reachable footprints",
    });
  }

  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
}
