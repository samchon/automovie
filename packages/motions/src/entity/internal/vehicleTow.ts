import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieJoint,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionPose,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { vehicleAdmission } from "./vehicleAdmission";
import { vehicleWheels } from "./vehicleWheels";

/*
 * A towed vehicle trailing a leader's site.
 *
 * The coupling stays on the site. Every axle rolls without sideways slip, so
 * the point it turns about moves along its own heading: the drawbar's heading
 * `θ` (from the coupling back to the only axle, or to a front axle's pivot)
 * turns at `θ' = (v_x cos θ − v_z sin θ) / r`, the site's velocity across the
 * drawbar over its horizontal reach `r`, and a four-wheeler's body heading `φ`
 * turns at the front pivot's velocity across the body over its length. That
 * is the tractrix the engine solves in closed form on a straight or an arc
 * (`AutoMovieEngineMotionVehicle.tow`); behind a leader on any path it is the
 * engine's adaptive integrator over the same rates, the one physical phase.
 *
 * With one axle the body pitches about it, or with a front axle's drawbar
 * hinge the hinge turns, so the lever from the pivot to the coupling reaches
 * the site's height above the ground: `r = sqrt(R² − h²)`, `h` the site's
 * height over the pivot. Each wheel rolls its own path: the axle's speed along
 * its heading less its lateral offset times the axle's turning rate.
 */
export function vehicleTow<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.ITowProps<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  const sheet: IAutoMovieVehicle.ITowed<Link> = props.vehicle;
  const front: IAutoMovieVehicle.ITowedFront<Link> | undefined = sheet.front;
  const linked: IAutoMovieMotionVehicleDriveFailure | null =
    vehicleAdmission.links(props.entity, roles(sheet));
  if (linked !== null) return linked;
  if (!(props.to > props.from))
    return refuse(
      "to",
      props.to,
      "the tow ends before it begins",
      "end the tow after it begins",
    );

  // The lever from the pivot (the front axle, or the only axle) to the coupling.
  const pivot: IAutoMovieVector3 = front?.pivot ?? sheet.axle;
  const lever: { y: number; z: number } = {
    y: sheet.coupling.y - pivot.y,
    z: sheet.coupling.z - pivot.z,
  };
  if (!(lever.z > 0))
    return refuse(
      "vehicle.coupling",
      sheet.coupling.z,
      "the coupling does not lie ahead of the axle that carries it",
      "put the coupling ahead of its axle, on the vehicle's centreline",
    );
  const body: number = front === undefined ? 0 : pivot.z - sheet.axle.z;
  if (front !== undefined && !(body > 0))
    return refuse(
      "vehicle.front.pivot",
      front.pivot.z,
      "the front axle does not lie ahead of the rear axle",
      "put the front pivot ahead of the rear axle",
    );
  const radius: number = Math.hypot(lever.y, lever.z);
  const rest: number = Math.atan2(lever.y, lever.z);
  const free: boolean = front === undefined || front.pitch !== undefined;
  const joints: ReadonlyMap<string, IAutoMovieJoint> = new Map(
    props.entity.rig.bones.map(
      (
        bone: IAutoMovieEntity<Link>["rig"]["bones"][number],
      ): [string, IAutoMovieJoint] => [bone.bone, bone.joint],
    ),
  );

  // The leader's site, its ground (the root's origin) and their velocities.
  const scope: IAutoMovieMotionEntityReader.IScope = {
    actor: props.leader.entity,
    reader: (): IAutoMovieMotionEntityReader => props.leader,
  };
  function hitch(seconds: number): IAutoMovieVector3 {
    return props.leader.site(props.site, seconds).position;
  }
  function ground(seconds: number): number {
    return props.leader.root(seconds).position.y;
  }

  // The lever's horizontal reach and its turn from rest at a site's height.
  function lift(height: number, floor: number): ILift {
    if (!free) return { reach: lever.z, pitch: 0, climb: 0 };
    const vertical: number = height - floor - pivot.y;
    const ratio: number = vertical / radius;
    const reach: number = radius * Math.sqrt((1 - ratio) * (1 + ratio));
    return {
      reach,
      pitch: rest - Math.atan2(vertical, reach),
      climb: -vertical / reach,
    };
  }

  // The wheels' lateral offsets from their axle's centre, in the root's frame.
  const frames: ReadonlyMap<Link, IAutoMovieTransform> = vehicleWheels.rest(
    props.entity,
  );
  const rear: readonly IWheelOffset<Link>[] = sheet.wheels.map(
    (wheel: IAutoMovieVehicle.IWheel<Link>): IWheelOffset<Link> => ({
      wheel,
      offset: frames.get(wheel.spin)!.translation.x - sheet.axle.x,
    }),
  );
  const fore: readonly IWheelOffset<Link>[] = (front?.wheels ?? []).map(
    (wheel: IAutoMovieVehicle.IWheel<Link>): IWheelOffset<Link> => ({
      wheel,
      offset: frames.get(wheel.spin)!.translation.x - pivot.x,
    }),
  );
  const headings: number = front === undefined ? 1 : 2;
  // The drawbar hinge's axis in the root's frame: its sign along `X` says
  // which way a positive value lifts the coupling.
  const hinge: number =
    front?.pitch === undefined
      ? 1
      : Math.sign(
          AutoMovieEngineQuaternion.rotateVector(
            frames.get(front.pitch)!.rotation,
            axis(joints.get(front.pitch)!),
          ).x,
        );
  if (hinge === 0)
    return refuse(
      "vehicle.front.pitch",
      front!.pitch,
      "the drawbar hinge does not turn about the vehicle's sideways axis",
      "name a drawbar hinge whose axis runs across the vehicle",
    );

  const start: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    props.leader.root(props.from).rotation,
    { x: 0, y: 0, z: 1 },
  );
  const yaw: number = Math.atan2(start.x, start.z);
  const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      f: (
        seconds: number,
        x: readonly number[],
      ): IAutoMovieIntegrateMotionTrajectory.IRate => {
        const v: IAutoMovieVector3 = AutoMovieEngineMotionFrame.sample(
          scope,
          { type: "site", entity: props.leader.entity, site: props.site },
          seconds,
        ).velocity;
        const rise: number = AutoMovieEngineMotionFrame.sample(
          scope,
          { type: "root", entity: props.leader.entity },
          seconds,
        ).velocity.y;
        const lifted: ILift = lift(hitch(seconds).y, ground(seconds));
        const reachRate: number = lifted.climb * (v.y - rise);
        const theta: number = x[0]!;
        const sin: number = Math.sin(theta);
        const cos: number = Math.cos(theta);
        const turn: number = (v.x * cos - v.z * sin) / lifted.reach;
        // The pivot's speed along the drawbar: the site's, less the reach's change.
        const along: number = v.x * sin + v.z * cos - reachRate;
        const rates: number[] = [turn];
        if (front === undefined) {
          for (const each of rear) rates.push(along - each.offset * turn);
          return { dx: rates };
        }
        const px: number = v.x - reachRate * sin - lifted.reach * turn * cos;
        const pz: number = v.z - reachRate * cos + lifted.reach * turn * sin;
        const phi: number = x[1]!;
        const bodyTurn: number =
          (px * Math.cos(phi) - pz * Math.sin(phi)) / body;
        const bodySpeed: number = px * Math.sin(phi) + pz * Math.cos(phi);
        rates.push(bodyTurn);
        for (const each of rear) rates.push(bodySpeed - each.offset * bodyTurn);
        for (const each of fore) rates.push(along - each.offset * turn);
        return { dx: rates };
      },
      x0: [
        ...Array.from({ length: headings }, (): number => yaw),
        ...rear.map((): number => 0),
        ...fore.map((): number => 0),
      ],
      t0: props.from,
      t1: props.to,
    });

  // Every knot reached the site and kept the front axle within its lock.
  let most: number = 0;
  for (const knot of trajectory.times) {
    const x: readonly number[] = trajectory.at(knot).x;
    const lifted: ILift = lift(hitch(knot).y, ground(knot));
    if (!x.every(Number.isFinite) || !(lifted.reach > 0))
      return refuse(
        "site",
        knot,
        `the coupling cannot reach ${props.site} at ${knot} s: the site stands higher or lower above the ground than the drawbar is long`,
        "draw the vehicle from a site within its drawbar's reach",
      );
    if (front !== undefined)
      most = Math.max(most, Math.abs(x[0]! - x[1]!) * DEGREES);
  }
  if (front !== undefined && most > front.lock)
    return {
      success: false,
      axis: "vehicle.front.lock",
      value: most,
      feasible: { type: "range", minimum: 0, maximum: front.lock, unit: "deg" },
      reason: `the leader's path turns the front axle ${most} degrees, past its ${front.lock} degree lock`,
      fix: "lead the vehicle on wider turns",
    };

  function pose(time: number): IAutoMovieMotionPose<Link> {
    const seconds: number = Math.min(props.to, Math.max(props.from, time));
    const x: readonly number[] = trajectory.at(seconds).x;
    const point: IAutoMovieVector3 = hitch(seconds);
    const floor: number = ground(seconds);
    const lifted: ILift = lift(point.y, floor);
    const theta: number = x[0]!;
    const phi: number = front === undefined ? theta : x[1]!;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 0, y: 1, z: 0 },
        phi * DEGREES,
      ),
      AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 1, y: 0, z: 0 },
        front === undefined ? lifted.pitch * DEGREES : 0,
      ),
    );
    const world: IAutoMovieVector3 = {
      x: point.x - Math.sin(theta) * lifted.reach,
      y: floor + pivot.y,
      z: point.z - Math.cos(theta) * lifted.reach,
    };
    const travels: Partial<Record<Link, number>> = {};
    const rolls: readonly number[] = x.slice(headings);
    [...rear, ...fore].forEach((each: IWheelOffset<Link>, i: number): void => {
      travels[each.wheel.spin] = vehicleWheels.travel(
        joints.get(each.wheel.spin)!,
        (rolls[i]! / each.wheel.radius) * DEGREES,
      );
    });
    if (front !== undefined) {
      travels[front.turn] = (theta - phi) * DEGREES;
      if (front.pitch !== undefined)
        travels[front.pitch] = (lifted.pitch / hinge) * DEGREES;
    }
    const root: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.subtract(
        world,
        AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
      ),
      rotation,
    };
    return { root, links: {}, travels };
  }
  const plan: IAutoMovieMotionEntityPlan<Link> = {
    entity: props.entity,
    from: props.from,
    to: props.to,
    pose,
    rate: (): null => null,
    cycles: [],
    instants: [],
  };
  return { success: true, plan };
}

/* A lever's reach, its turn from rest and the reach's change per unit rise. */
interface ILift {
  /* The horizontal distance from the pivot to the coupling, metres. */
  reach: number;

  /* The turn from rest about the root's `X` that lifts the coupling, radians. */
  pitch: number;

  /* The reach's change per metre the site rises over the pivot. */
  climb: number;
}

/* A wheel and its lateral offset from its axle's centre, metres. */
interface IWheelOffset<Link extends string> {
  wheel: IAutoMovieVehicle.IWheel<Link>;
  offset: number;
}

/* The links a towed sheet names, with the joint types their roles take. */
function roles<Link extends string>(
  sheet: IAutoMovieVehicle.ITowed<Link>,
): vehicleAdmission.IRole<Link>[] {
  const list: vehicleAdmission.IRole<Link>[] = sheet.wheels.map(
    (
      wheel: IAutoMovieVehicle.IWheel<Link>,
      i: number,
    ): vehicleAdmission.IRole<Link> => ({
      link: wheel.spin,
      field: `vehicle.wheels[${i}].spin`,
      types: TURNING,
    }),
  );
  if (sheet.front !== undefined) {
    list.push({
      link: sheet.front.turn,
      field: "vehicle.front.turn",
      types: ["revolute"],
    });
    if (sheet.front.pitch !== undefined)
      list.push({
        link: sheet.front.pitch,
        field: "vehicle.front.pitch",
        types: ["revolute"],
      });
    sheet.front.wheels.forEach(
      (wheel: IAutoMovieVehicle.IWheel<Link>, i: number): void => {
        list.push({
          link: wheel.spin,
          field: `vehicle.front.wheels[${i}].spin`,
          types: TURNING,
        });
      },
    );
  }
  return list;
}

/* A joint's axis; a revolute joint's, `+X` for any other. */
function axis(joint: IAutoMovieJoint): IAutoMovieVector3 {
  return joint.type === "revolute" ? joint.axis : { x: 1, y: 0, z: 0 };
}

/* A refusal at a field. */
function refuse(
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): IAutoMovieMotionVehicleDriveFailure {
  return { success: false, axis, value, feasible: null, reason, fix };
}

/* Joint types a wheel's spin turns on. */
const TURNING: readonly string[] = ["continuous", "revolute"];

/* Degrees per radian. */
const DEGREES: number = 180 / Math.PI;
