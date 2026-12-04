import {
  AutoMovieEngineAir,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../../internal/action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanLegGoal } from "../../internal/limb-chain-placement/prepareHumanLegGoal";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { exerciseKeyShown } from "../../internal/exercise-keys/exerciseKeyShown";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedScalar } from "../../internal/prepared-track-sampling/prepareReadPreparedScalar";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../internal/body-kinematics/humanPostureHeadingAngles";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanShapeBlend } from "../../internal/pose-shape-blend/prepareHumanShapeBlend";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareHumanFlightSwing } from "./prepareHumanFlightSwing";

/** Prepare a virtual pivoted rope, the attached performer and the landing. */
export function prepareHumanFlightSwingPart<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ISwing<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { phases, rope }: IAutoMovieMotionHumanFlight.ISwing<Instant> = props;
  const start: number = phases.time(props.start);
  const release: number = phases.time(props.release);
  const end: number = phases.time(props.end);
  const swing: prepareHumanFlightSwing.IHumanSwingFlight = prepareHumanFlightSwing.prepare(
    context,
    props,
    start,
  );
  const touchdown: number = start + swing.timing.touchdown;
  const earliest: number = start + swing.timing.duration;
  const expectedRelease: number = start + swing.timing.release;
  const roundoff: number = 16 * Number.EPSILON * Math.max(1, end, earliest);
  if (Math.abs(release - expectedRelease) > roundoff)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "release",
      value: release,
      feasible: { kind: "range", minimum: expectedRelease, maximum: expectedRelease, unit: "s" },
      reason: "the release must use the measured pendulum second",
      fix: "use the release second from swung",
    });
  if (end + roundoff < earliest)
    AutoMovieMotionHumanRefusal.Bound.least("end", end, earliest, "s");

  const support: IAutoMovieMotionHumanContactWindow.ISupport = landingSupport();
  const ropeFrame: IAutoMovieRigidTransform = admitRope();
  const axis: IAutoMovieVector3 = {
    x: -swing.direction.z,
    y: 0,
    z: swing.direction.x,
  };
  const prepared: ISwingAngle = prepareSwingAngle(
    swing,
    axis,
    ropeFrame.rotation,
    start,
    release,
    body.measure.stature,
  );
  const angle: (time: number) => number = prepareReadPreparedScalar(
    prepared.angle,
  );
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const q0: IAutoMovieQuaternion = humanPostureHeading(swing.entry);
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    swing.entry.root,
    swing.anchor,
  );
  const atRelease: IAutoMovieQuaternion = turn(
    AutoMovieEngineMath.degrees(angle(release)),
  );
  const toStand: (share: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      AutoMovieEngineQuaternion.multiply(atRelease, q0),
      humanPostureHeading(swing.standing),
    );
  const localHip: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(q0),
    AutoMovieEngineVector3.subtract(swing.hips, swing.entry.root),
  );
  const air: ReturnType<typeof AutoMovieEngineAir.prepareProjectile> =
    AutoMovieEngineAir.prepareProjectile({
      origin: swing.releasePosition,
      velocity: swing.releaseVelocity,
      gravity: { x: 0, y: -AutoMovieEngineGravity.STANDARD, z: 0 },
    });
  const flight: number = touchdown - release;
  const arrival: ReturnType<typeof air> = air(flight);
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    arrival.position,
    swing.standingHips,
  );
  const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    swing.standing.root,
    delta,
  );
  const legs: IAutoMovieMotionHumanPosture["limbs"] = swing.standing.limbs;
  const left: ReturnType<typeof prepareHumanLegGoal> = prepareFoot("left");
  const right: ReturnType<typeof prepareHumanLegGoal> = prepareFoot("right");
  const standingJoints: IAutoMovieMotionHumanPosture["joints"] = exerciseKeyShown(
    prepareResolveHumanPosture(body)(swing.standing).pose,
  ).joints;
  const jointBlend: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(swing.entry.joints, standingJoints);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // The existing swing's reserved landing interval first eases the root
  // down at the incoming vertical rate, then returns it to the standing key.
  const compress: number = (earliest - touchdown) / 2;
  const lowest: number = touchdown + compress;
  const sink: number = (-arrival.velocity.y * compress) / 3;
  const returned: number = 1 / (end - lowest);
  const name: string = `flightSwing:${start}:${end}`;

  return prepareHumanPart({
    tracks: [
      {
        type: "posture", name, slot: 0, start, end, over: true,
        channels: HUMAN_CHANNEL_ORDER, driven: HUMAN_CHANNEL_ORDER, read,
      },
      { type: "goals", of: name, slot: 0, start: touchdown, end },
      {
        type: "prop", prop: rope.entity!, start, end: release,
        position: prepareHumanCurve({
          type: "vector",
          keys: [{ type: "stop", time: start, value: ropeFrame.position }],
        }),
        rotation: prepared.rotation,
      },
    ],
    events: [
      { name: "takeoff", time: start },
      { name: "release", time: release },
      { name: "touchdown", time: touchdown },
    ],
    contacts: [
      ...(["leftHand", "rightHand"] as const).map(
        (part): IAutoMovieMotionHumanContactWindow => ({
          part,
          kind: "grip",
          region: part === "leftHand" ? "palmLeft" : "palmRight",
          start: start / phases.end,
          end: release / phases.end,
          support: { kind: "prop", subject: rope.entity!, point: rope.site, carries: false },
        }),
      ),
      ...(["leftFoot", "rightFoot"] as const).map(
        (part): IAutoMovieMotionHumanContactWindow => ({
          part, kind: "plant", start: touchdown / phases.end, end: end / phases.end, support,
        }),
      ),
    ],
    ends: { kind: "standing" },
    flights: 1,
  });

  function read(t: number): IAutoMovieMotionHumanPosture {
    if (t < release) {
      const q: IAutoMovieQuaternion = turn(
        AutoMovieEngineMath.degrees(angle(t)),
      );
      return {
        ...humanPostureHeadingAngles(AutoMovieEngineQuaternion.multiply(q, q0)),
        root: AutoMovieEngineVector3.add(
          swing.anchor,
          AutoMovieEngineQuaternion.rotateVector(q, arm),
        ),
        joints: swing.entry.joints,
        limbs: {},
      };
    }
    if (t < touchdown) {
      const elapsed: number = t - release;
      const weight: number = share(elapsed / flight);
      const q: IAutoMovieQuaternion = toStand(weight);
      return {
        ...humanPostureHeadingAngles(q),
        root: AutoMovieEngineVector3.subtract(
          air(elapsed).position,
          AutoMovieEngineQuaternion.rotateVector(q, localHip),
        ),
        joints: jointBlend(weight),
        limbs: {},
      };
    }
    const weight: number = t < lowest
      ? 1 - (1 - (t - touchdown) / compress) ** 3
      : 1 - share((t - lowest) * returned);
    const posture: IAutoMovieMotionHumanPosture = {
      ...swing.standing,
      root: { ...root, y: root.y - sink * weight },
      joints: standingJoints,
      limbs: {},
    };
    return {
      ...posture,
      limbs: { leftLeg: left(posture), rightLeg: right(posture) },
    };
  }

  function prepareFoot(side: "left" | "right"): ReturnType<typeof prepareHumanLegGoal> {
    const goal = legs[`${side}Leg`]!;
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: AutoMovieEngineVector3.add(goal.point, delta),
      rotation: goal.rotation!,
    };
    return prepareHumanLegGoal(body, side, placement, true);
  }

  function landingSupport(): IAutoMovieMotionHumanContactWindow.ISupport {
    const { landing }: prepareHumanFlightSwing.IHumanSwingFlight = swing;
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      landing.rotation,
      UP,
    );
    if (up.y >= Math.cos((AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180)) {
      if (props.landing.type === "world") return { kind: "ground", height: landing.position.y };
      if (
        (props.landing.type === "root" || props.landing.type === "site") &&
        props.landing.entity !== undefined
      ) {
        const subject: string = props.landing.entity;
        const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
        if (
          reader.restsThrough?.(context.offset + end) === true ||
          (reader.prop.fixed === true &&
            reader.prop.motion === undefined &&
            reader.prop.soft === undefined &&
            reader.prop.mounted === undefined &&
            reader.prop.worn === undefined &&
            reader.prop.point === undefined &&
            reader.prop.tracks === undefined &&
            (reader.prop.articulate === undefined || reader.prop.hasArticulations === false))
        )
          return {
            kind: "prop",
            subject,
            ...(props.landing.type === "site" ? { point: props.landing.site } : {}),
          };
      }
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "landing",
      value: props.landing,
      reason: "the landing must provide a fixed level support frame",
      fix: "use a world plane or a stationary prop root or site",
    });
  }

  function admitRope(): IAutoMovieRigidTransform {
    if (rope.entity === undefined)
      throw ropeRefusal("the rope must name a movable prop with a bar site");
    const reader: IAutoMovieMotionHumanPropReader = context.prop(rope.entity);
    const bar: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
      (item): boolean => item.id === rope.site && item.kind === "bar",
    );
    if (
      reader.prop.fixed || reader.prop.soft !== undefined ||
      reader.prop.motion !== undefined || reader.prop.held !== undefined ||
      reader.prop.worn !== undefined || reader.prop.mounted !== undefined ||
      bar?.length === undefined || bar.length <= 0
    ) throw ropeRefusal("the rope needs an independently movable rigid bar site");
    const frame: IAutoMovieRigidTransform = reader.frame(
      context.offset + start,
    );
    if (AutoMovieEngineVector3.distance(frame.position, swing.anchor) > AutoMovieEngineFilmTolerance.REFINEMENT)
      throw ropeRefusal("the virtual rope prop's origin must coincide with its pivot");

    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        bar.frame.translation,
      ),
    );
    const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(frame.rotation, bar.frame.rotation),
      { x: 1, y: 0, z: 0 },
    );
    const bones: IAutoMovieResolvedBones = preparePoseBones(body, ["leftHand", "rightHand"])(
      prepareAssembleHumanPosture(body)(swing.entry).pose,
    );
    for (const side of ["palmLeft", "palmRight"] as const) {
      const palm = body.surfaces.regions[side];
      const bone = bones[AutoMovieEngineBoneIndex[palm.bone]]!;
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        bone.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, palm.point),
      );
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        centre,
      );
      const distance: number = AutoMovieEngineVector3.distance(
        offset,
        AutoMovieEngineVector3.scale(
          along,
          AutoMovieEngineMath.clamp(
            AutoMovieEngineVector3.dot(offset, along),
            -bar.length / 2,
            bar.length / 2,
          ),
        ),
      );
      if (distance > (bar.aperture ?? 0) / 2 + AutoMovieEngineFilmTolerance.SITE)
        throw ropeRefusal("both displayed palms must meet the bar at take-off");
    }
    return frame;
  }

  function ropeRefusal(reason: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "rope",
      value: rope,
      reason,
      fix: "stage both hands on a movable rope prop with its root at the anchor",
    });
  }
}

interface ISwingAngle {
  angle: IAutoMovieMotionHumanPreparedCurve;
  rotation: IAutoMovieMotionHumanPreparedCurve;
}

/** Fit equal Hermite spans of the pendulum angle for both the body and prop. */
function prepareSwingAngle(
  swing: prepareHumanFlightSwing.IHumanSwingFlight,
  axis: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  start: number,
  release: number,
  stature: number,
): ISwingAngle {
  const rotated: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
    axis,
  );
  const radius: number = AutoMovieEngineVector3.distance(
    swing.hips,
    swing.anchor,
  );
  const radiusSquared: number = radius ** 2;
  const initial: number = angleOf(
    AutoMovieEngineVector3.subtract(swing.hips, swing.anchor),
  );
  const omega: number = Math.PI / swing.trajectory.half;
  const span: number = release - start;
  // Hermite remainder bounds displacement at every point through the angle.
  const divisions: number = Math.max(1, Math.ceil(omega * span * (
    ((radius + stature) * Math.abs(initial)) /
    (384 * AutoMovieEngineFilmTolerance.REFINEMENT)
  ) ** 0.25));
  const times: number[] = [start];
  const angular: number[] = [];
  const coefficients: number[] = [];
  const origins: number[] = [];
  let a: number = 0;
  let rate: number = 0;
  for (let i: number = 1; i <= divisions; ++i) {
    const nextTime: number = i === divisions
      ? release
      : start + (i * span) / divisions;
    const next: number = i === divisions
      ? swing.timing.release
      : nextTime - start;
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      i === divisions ? swing.releasePosition : swing.trajectory.at(next),
      swing.anchor,
    );
    const velocity: IAutoMovieVector3 = i === divisions
      ? swing.releaseVelocity
      : swing.trajectory.velocity(next);
    const value: number = angleOf(offset) - initial;
    const speed: number = AutoMovieEngineVector3.dot(
      axis,
      AutoMovieEngineVector3.cross(offset, velocity),
    ) / radiusSquared;
    const width: number = nextTime - times[times.length - 1]!;
    const slope: number = (value - a) / width;
    const quadratic: number = (3 * slope - 2 * rate - speed) / width;
    const cubic: number = (rate + speed - 2 * slope) / width ** 2;
    const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rotated(AutoMovieEngineMath.degrees(a)),
      rotation,
    );
    origins.push(q.x, q.y, q.z, q.w);
    for (const component of [local.x, local.y, local.z])
      coefficients.push(0, component * rate, component * quadratic, component * cubic);
    angular.push(a, rate, quadratic, cubic);
    times.push(nextTime);
    a = value;
    rate = speed;
  }
  return {
    angle: { times, width: 1, degree: 3, coefficients: angular },
    rotation: { times, width: 4, degree: 3, coefficients, origins },
  };

  function angleOf(offset: IAutoMovieVector3): number {
    return Math.atan2(
      AutoMovieEngineVector3.dot(offset, swing.direction),
      -offset.y,
    );
  }
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
