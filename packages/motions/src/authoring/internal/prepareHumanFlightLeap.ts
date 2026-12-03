import {
  AutoMovieEngineAir,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightLeapt,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { jumpLanding } from "../../compose/airborne/jumpLanding";
import { prepareHumanLegGoal } from "../../compose/internal/prepareHumanLegGoal";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "./prepareHumanBeneath";
import { prepareHumanFlightTakeoffLanding } from "./prepareHumanFlightTakeoffLanding";

export namespace prepareHumanFlightLeap {
  /** Prepare the carried release, ballistic flight and two-foot landing. */
  export function prepare<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ILeap<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, seat, push }: IAutoMovieMotionHumanFlight.ILeap<Instant> = props;
    const start: number = phases.time(props.start);
    const time: number = phases.time(props.time);
    const end: number = phases.time(props.end);
    const { within } = AutoMovieMotionHumanRefusal.Bound;
    within("start", start, 0, phases.end, "s");
    within("time", time, start, phases.end, "s", "minimum");
    within("end", end, time, phases.end, "s", "minimum");
    const leap: ILeap = prepareLeap(context, {
      seat,
      time: start,
      ...(push === undefined ? {} : { push }),
    });
    const expected: number = start + leap.measure.duration;
    if (Math.abs(time - expected) > 16 * Number.EPSILON * Math.max(1, time, expected))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: "time", value: time,
        feasible: { kind: "range", minimum: expected, maximum: expected, unit: "s" },
        reason: "the touchdown cue does not match the measured floor crossing",
        fix: "add the seconds from measureLeap to the release cue",
      });
    const { body }: IAutoMovieMotionHumanActionContext = context;
    const { entry, geometry, approach }: ILeap = leap;
    const arrived: ReturnType<ILeap["flight"]> = leap.flight(
      leap.measure.duration,
    );
    const feet: Parameters<typeof prepareHumanFlightTakeoffLanding.prepareFlightLandingPart>[1]["feet"] = {
      left: {
        ...geometry.feet.left,
        ankle: AutoMovieEngineVector3.add(
          geometry.feet.left.ankle,
          leap.measure.landing,
        ),
        height: 0,
      },
      right: {
        ...geometry.feet.right,
        ankle: AutoMovieEngineVector3.add(
          geometry.feet.right.ankle,
          leap.measure.landing,
        ),
        height: 0,
      },
    };
    const posture: IAutoMovieMotionHumanPosture = {
      ...approach,
      root: arrived.position,
    };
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
    const fitted: IAutoMoviePose = prepareResolveHumanPosture(body)({
      ...posture,
      limbs: { leftLeg: left(posture), rightLeg: right(posture) },
    }).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const joint of fitted.joints)
      joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    const into: IAutoMovieMotionHumanPreparedPart = prepareHumanFlightTakeoffLanding.prepareFlightLandingPart(
      context,
      {
        start: time,
        end,
        clockEnd: phases.end,
        posture: { ...posture, joints },
        speed: -arrived.velocity.y,
        feet,
      },
    );
    const rotation: (weight: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
      humanPostureHeading(entry),
      humanPostureHeading(posture),
    );
    const blend: ReturnType<typeof prepareHumanShapeBlend> = prepareHumanShapeBlend(
      entry.joints,
      joints,
    );
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const rate: number = 1 / leap.measure.duration;
    const channels: IAutoMovieMotionHumanPreparedPosture["channels"] = [
      "root",
      "trunk",
      "leftLeg",
      "rightLeg",
    ];
    const held: IAutoMovieMotionHumanPreparedPosture[] = [];
    const contacts: IAutoMovieMotionHumanContactWindow[] = [];
    if (leap.carry !== undefined && leap.carry.start < start) {
      held.push({
        type: "posture",
        name: `leapSeat:${leap.carry.start}:${start}`,
        slot: 0,
        start: leap.carry.start,
        end: start,
        over: false,
        channels: ["root"],
        driven: ["root"],
        read: leap.carry.read,
      });
      contacts.push({
        part: "seat",
        kind: "seat",
        start: leap.carry.start / phases.end,
        end: start / phases.end,
        support: leap.carry.support,
      });
    }
    return prepareHumanPart({
      tracks: [
        ...held,
        {
          type: "posture",
          name: `flightLeap:${start}:${time}`,
          slot: 0,
          start,
          end: time,
          over: true,
          channels,
          driven: channels,
          read: (t: number): IAutoMovieMotionHumanPosture => {
            const elapsed: number = t - start;
            const weight: number = share(elapsed * rate);
            return {
              ...humanPostureHeadingAngles(rotation(weight)),
              root: leap.flight(elapsed).position,
              joints: blend(weight),
              limbs: {},
            };
          },
        },
        ...into.tracks,
      ],
      contacts: [...contacts, ...into.contacts],
      events: [{ name: "left", time: start }, ...into.events],
      ends: { kind: "standing" },
      flights: 1,
    });
  }

  /** Measure the release and its next descending floor crossing. */
  export function measureHumanFlightLeap(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureLeap,
  ): IAutoMovieMotionHumanFlightLeapt {
    return prepareLeap(context, props).measure;
  }

  interface ILeap {
    measure: IAutoMovieMotionHumanFlightLeapt;
    entry: IAutoMovieMotionHumanPosture;
    approach: IAutoMovieMotionHumanPosture;
    geometry: ReturnType<ReturnType<typeof jumpLanding.prepareJumpLanding>>;
    flight: ReturnType<typeof AutoMovieEngineAir.prepareProjectile>;
    carry?: ICarry;
  }

  interface ICarry {
    start: number;
    read: (t: number) => IAutoMovieMotionHumanPosture;
    support: IAutoMovieMotionHumanContactWindow.ISupport;
  }

  /**
   * Adapt AutoMovie eb9a001caed3a263b994c92a27c0cd49d8ac988f,
   * lexicon/internal/HumanUnseat.ts and HumanUnseatFlight.ts: release at the
   * carried point's speed and solve its next descending root-plane crossing.
   */
  function prepareLeap(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureLeap,
  ): ILeap {
    const { seat, time, push }: IAutoMovieMotionHumanFlight.IMeasureLeap = props;
    const first: number = Math.max(0, context.entry.time - context.offset);
    AutoMovieMotionHumanRefusal.Bound.least("time", time, first, "s");
    const support = context.entry.supports.find(
      (item) => item.part === "seat" && item.kind === "seat",
    );
    if (context.entry.base.kind !== "seated" || seat.entity === undefined ||
        support?.support.kind !== "prop" || support.support.subject !== seat.entity || support.support.point !== seat.site)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base", axis: "seat", value: seat,
        reason: "the displayed entry does not bear on this carrying seat",
        fix: "enter from a seated action that names this exact prop site",
      });
    const sample: IAutoMovieMotionFrameSample = AutoMovieMotionHumanFrame.prepareSample(context, { target: seat })(
      time,
    );
    const basis: IAutoMovieRigidTransform = sample.transform;
    const beneath: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanBeneath(
      context,
    );
    let entry: IAutoMovieMotionHumanPosture = beneath(time);
    let carry: ICarry | undefined;
    if (time !== first && (context.beneath?.length ?? 0) === 0) {
      const frameAt: (t: number) => IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
        context,
        { target: seat },
      );
      const place: (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture = prepareCarriage(
        entry,
        frameAt(first),
      );
      carry = {
        start: first,
        read: (t: number): IAutoMovieMotionHumanPosture => place(frameAt(t)),
        support: support.support,
      };
      entry = place(basis);
    }
    const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      entry.root,
      basis.position,
    );
    const carried: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      sample.velocity,
      AutoMovieEngineVector3.cross(sample.angularVelocity, arm),
    );
    const velocity: IAutoMovieVector3 = push === undefined
      ? carried
      : AutoMovieEngineVector3.add(
          carried,
          AutoMovieEngineQuaternion.rotateVector(basis.rotation, push),
        );
    const geometry: ILeap["geometry"] = jumpLanding.prepareJumpLanding(context.body, ZERO, entry.yaw, 0, context.body.upright.lean, false)(
      0,
    );
    const drop: number = entry.root.y - geometry.touched.y;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const discriminant: number = velocity.y ** 2 + 2 * g * drop;
    if (drop < 0 || discriminant <= 0) throw noFlight(drop);
    const descending: number = Math.sqrt(discriminant);
    const duration: number = velocity.y < 0
      ? (2 * drop) / (descending - velocity.y)
      : (velocity.y + descending) / g;
    if (duration <= 0) throw noFlight(drop);
    const flight: ILeap["flight"] = AutoMovieEngineAir.prepareProjectile({
      origin: entry.root,
      velocity,
      gravity: { x: 0, y: -g, z: 0 },
    });
    const arrived: IAutoMovieVector3 = flight(duration).position;
    const landing: IAutoMovieVector3 = {
      x: arrived.x - geometry.touched.x,
      y: 0,
      z: arrived.z - geometry.touched.z,
    };
    return {
      measure: { success: true, duration, velocity, landing },
      entry,
      geometry,
      flight,
      ...(carry === undefined ? {} : { carry }),
      approach: {
        ...entry,
        pitch: 0,
        roll: 0,
        joints: { ...entry.joints, hips: [0, 0, 0] },
      },
    };
  }

  /** Hold the displayed root and attitude in the seat site's frame. */
  function prepareCarriage(
    entry: IAutoMovieMotionHumanPosture,
    initial: IAutoMovieRigidTransform,
  ): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
    const relative: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(initial)(
      entry.root,
    );
    const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(initial.rotation),
      humanPostureHeading(entry),
    );
    return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanPosture => ({
      ...entry,
      ...humanPostureHeadingAngles(AutoMovieEngineQuaternion.multiply(frame.rotation, heading)),
      root: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, relative),
      ),
    });
  }

  function noFlight(height: number): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "seat",
      value: height,
      reason: "the seat release does not produce a descending flight to the world floor",
      fix: "stage the seated root above its touchdown height or give it an upward push from the floor",
    });
  }

  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
}
