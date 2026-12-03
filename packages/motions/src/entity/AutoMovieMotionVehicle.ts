import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineGroundImprint,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieJoint,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

import { driveAckermann } from "./internal/driveAckermann";
import { driveDifferential } from "./internal/driveDifferential";
import { driveHull } from "./internal/driveHull";
import { driveTracked } from "./internal/driveTracked";
import { driveTwoWheel } from "./internal/driveTwoWheel";
import { prepareVehicleImprint } from "./internal/prepareVehicleImprint";
import { vehicleAdmission } from "./internal/vehicleAdmission";
import { vehicleRide } from "./internal/vehicleRide";
import { vehicleRoles } from "./internal/vehicleRoles";
import { vehicleWheels } from "./internal/vehicleWheels";

/**
 * Vehicle laws: a car, a wheelchair, a bicycle, a motorcycle or a boat driven,
 * wheeled, ridden or rowed along a trajectory, as its entity's pose over film
 * seconds.
 *
 * Each law reads the vehicle's entity, its kinematic sheet
 * (`IAutoMovieVehicle`) and a planned trajectory
 * (`AutoMovieEngineMotionTrajectoryPlanner.plan`), and composes the engine's closed forms;
 * nothing is stepped. The root follows the trajectory and is leaned
 * (`AutoMovieEngineMotionVehicle.lean`), sprung
 * (`AutoMovieEngineMotionSuspension`) or fitted on its surface
 * (`AutoMovieEngineMotionGroundFit`) as the sheet says. The steering column is
 * the bicycle model's Ackermann angle times the steering ratio
 * (`AutoMovieEngineMotionVehicle.ackermann`), each road wheel spins by its own
 * path length over its radius, a fork turns by its caster-corrected kinematic
 * steer, a crank by the driven wheel's roll over the gear's development, and
 * oars sweep World Rowing's stroke cycle. The plan publishes each wheel's spin,
 * the crank and the stroke as cycles, and adds the crank's top dead centres and
 * the oars' catches to the trajectory's instants, so the people driving, riding and
 * rowing phase-lock to them. A towed cart, wagon or trailer is not driven but
 * trailed behind the entity that draws it (`tow`), the one law that integrates:
 * behind a leader on any path its drawbar's tractrix has no closed form.
 */
export namespace AutoMovieMotionVehicle {
  /** A car and the path interval on which it slides. */
  export interface ISlide<
    Link extends string,
  > extends Omit<IAutoMovieMotionVehicleDrive.IProps<Link>, "vehicle" | "slips"> {
    /** The steered car and its wheel links. */
    vehicle: IAutoMovieVehicleAckermann<Link>;
    /** The entry and exit stations, chassis angle, ramps and tyre data. */
    slide: Omit<IAutoMovieMotionVehicleDrive.ISlip, "handbrake">;
  }

  /** A straight skid with the chassis aligned to the course. */
  export interface ISkid<
    Link extends string,
  > extends Omit<ISlide<Link>, "slide"> {
    /** The rear axle locks between these stations. */
    slide: Omit<ISlide<Link>["slide"], "angle">;
  }

  /** Countersteer through a slide with the rear wheels rolling. */
  export function drift<Link extends string>(
    { slide, ...ride }: ISlide<Link>,
  ): IAutoMovieMotionVehicleDrive.IResult<Link> {
    return drive({ ...ride, slips: [{ ...slide, handbrake: false }] });
  }

  /** Lock the rear wheels on the specified stretch with the chassis aligned to the course. */
  export function skid<Link extends string>(
    { slide, ...ride }: ISkid<Link>,
  ): IAutoMovieMotionVehicleDrive.IResult<Link> {
    return drive({ ...ride, slips: [{ ...slide, angle: 0, handbrake: true }] });
  }

  /** Lock the rear wheels and yaw the chassis through the authored turn. */
  export function handbrakeTurn<Link extends string>(
    { slide, ...ride }: ISlide<Link>,
  ): IAutoMovieMotionVehicleDrive.IResult<Link> {
    return drive({ ...ride, slips: [{ ...slide, handbrake: true }] });
  }

  /**
   * Plan a vehicle along a trajectory.
   *
   * The plan's window is the trajectory's, from its first knot to its last; a
   * sprung body keeps settling after it, so such a plan ends at infinity. Every
   * value is a pure function of film seconds: the same second reads the same in
   * any order and at any rate.
   *
   * - `ackermann`: the column turns `ratio` times the mean road-wheel angle,
   *   positive to the left and flipped on a reversed stretch; uncoupled steer
   *   links take their own wheel's Ackermann angle, and steer links coupled to
   *   the column are left to their coupling. A surface fits the body on its
   *   four tyre patches and gives each strut the ground's rise into its patch.
   *   Authored slides prepare steering corrections and tyre roll at the wheel
   *   integration grid and the ramp boundaries, interpolating by path distance.
   *   Locking the rear wheels pauses both their joint travel and their cycles.
   *   A pose read samples the surface once for both results. A suspension
   *   pitches, rolls and heaves the body about that placement under the
   *   chassis's acceleration, exact on the trajectory's piecewise-smooth
   *   acceleration. The driver asks for the speed's gain plus the road load
   *   (SAE J1263's coast-down model), so the accelerator stays pressed to hold
   *   a speed, a loss within the road load is a lift-off with both pedals
   *   released, and the brake answers only a loss beyond it; each pedal is
   *   pressed in proportion, full at its pedal's acceleration. Standing still,
   *   each pedal takes its hold.
   * - `differential`: the wheels spin by their own paths about the driven axle's
   *   turn centre.
   * - `tracked`: the trajectory carries the chassis. Each belt rolls by the
   *   advance at its side of the turn. Its shoes follow the closed loop and
   *   its wheels turn by that same belt travel divided by their radius.
   * - `two-wheel`: the root leans by the steady balance `atan(v² κ / g)` with the
   *   tyre's crown correction, toward the turn's inside; the fork turns `atan(L
   *   κ cos φ / cos ε)`, held at its stops, with `κ` the curvature of the
   *   tyres' contact path, `κ − h φ'' / (v² cos φ)`, when the sheet gives the
   *   centre of mass's height `h`: the countersteer that rolls the vehicle into
   *   a bend's lean, finite on a trajectory whose curvature rate is continuous (a
   *   Bloss easement). A chain drive's crank turns 360 degrees per development
   *   of the driven wheel's roll in the gear whose cadence lies nearest the
   *   rider's preferred cadence; it stands still through the coasts and through
   *   any corner leaned at or past the pedal's strike angle, which the rider
   *   enters with the outside pedal down (road cycling cornering technique:
   *   coast through the bend outside pedal down, resume on the exit; Cycling
   *   Weekly, Bike handling techniques: cornering,
   *   https://cyclingweekly.com/fitness/training/bike-handling-techniques-improve-cornering-148960).
   * - `hull`: a surface floats the hull on its sample points; oars sweep from the
   *   catch to the finish through the drive and back through the recovery, the
   *   drive taking the rhythm's share of a stroke at the stroke rate `60 v /
   *   stroke`, each end eased on the minimum-jerk share. The blade enters over
   *   the catch slip, is held covered at its working depth through the drive
   *   and leaves over the release slip (Rowing Canada, Canadian Rowing Model
   *   Technique, 2020,
   *   https://rowingcanada.org/uploads/2020/11/Canadian-Rowing-Model-Technique_FINAL.pdf:
   *   hold the blade's depth until the extraction); through the recovery it
   *   rises clear of the water, travels feathered when its oars feather, and
   *   comes back square to the surface for the next catch. Excluded: the hull's
   *   surge within a stroke, its speed rising through the drive and falling
   *   through the recovery; no cited fixed-seat data gives its size, so the
   *   hull runs the trajectory's speed.
   *
   * @param props The entity, its sheet, the trajectory, the surface, the coasts and
   *   the rider's cadence.
   * @returns The plan, or the first refusal: a sheet link the rig lacks or of
   *   the wrong joint type; a bend tighter than the lock, than the root's
   *   distance to its axle, or than the lean limit allows at its speed; a
   *   curvature step taken at speed under a steered or leaning vehicle; a
   *   reversed stretch under a chain drive; a chain with no gear or a tooth
   *   count that is not a positive integer; a coast out of order or off the
   *   trajectory; a body the suspension's oscillator does not admit; or support
   *   points no plane carries; or a tracked belt whose loop, shoe joints or
   *   wheel axes cannot express the prepared belt motion.
   */
  export function drive<Link extends string>(
    props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  ): IAutoMovieMotionVehicleDrive.IResult<Link> {
    const ride: vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDriveFailure =
      prepare(props);
    if ("success" in ride) return ride;
    const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [
      ...trajectory.instants.map(
        (
          instant: IAutoMovieMotionTrajectory.IPlanInstant,
        ): IAutoMovieMotionEntityPlan.IInstant => ({
          name: instant.label,
          time: instant.time,
        }),
      ),
      ...ride.instants,
    ].sort(
      (
        a: IAutoMovieMotionEntityPlan.IInstant,
        b: IAutoMovieMotionEntityPlan.IInstant,
      ): number => a.time - b.time,
    );
    return {
      success: true,
      plan: {
        entity: props.entity,
        start: trajectory.knots[0]!,
        end: ride.settles ? trajectory.knots.at(-1)! : Infinity,
        pose: (t: number): IAutoMovieMotionPose<Link> =>
          ride.pose(trajectory.at(t), t),
        rate: ride.analytic
          ? (t: number): IAutoMovieMotionFrameSample | null =>
              vehicleRide.rate(trajectory.at(t))
          : (): null => null,
        cycles: ride.cycles,
        instants,
      },
    };
  }

  /**
   * One fixed section of a tyre track over a half-open film interval.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the spin link, film interval, load unit and world outline.
   * @evidence contracts/development/design.md#principled-representation The section start binds a posed tyre contact and its half-open interval sets the period under load.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Extends the shared film interval with only the wheel, load and authored outline.
   */
  export interface IImprintContact<
    Link extends string,
  > extends IAutoMovieMotionInterval {
    /** The road wheel's spin link in the drive plan. */
    wheel: Link;

    /** Constant vertical load over the section, in newtons. */
    load: number;

    /** The section's rectilinear outline on the material's world XZ grid. */
    outline: readonly IAutoMovieVector3[];
  }

  /**
   * An existing road-car drive and its authored tyre-track sections.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the placed drive, its matching sheet, original road and contact ordering.
   * @evidence contracts/development/design.md#principled-representation The drive fixes the entity pose and film window. The matching sheet names the wheels and their rolling radii.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Reuses the existing vehicle plan and Engine imprint ground and material contracts.
   */
  export interface IImprint<
    Link extends string,
  > extends Pick<AutoMovieEngineGroundImprint.IProps, "ground" | "material"> {
    /** The successful plan from `drive`. */
    plan: IAutoMovieMotionEntityPlan<Link>;

    /** The sheet used to drive the entity, with the wheels' rolling radii. */
    vehicle: IAutoMovieVehicleAckermann<Link>;

    /** Loaded sections in nondecreasing start order on the drive's film clock. */
    contacts: readonly IImprintContact<Link>[];
  }

  /**
   * Press fixed tyre-track sections from a placed road car.
   *
   * A loaded section on yielding ground must enclose the displayed wheel's
   * lowest tread point at its start. The point must lie on the original road
   * within the rigid contact bound. Use separate authored sections along the
   * route. A section presses at its start and remains after its load ends.
   * Pass the prepared `at` reader as `surface` to a later Ackermann drive to
   * fit its tyre supports on the marked road at each film second.
   *
   * @param props The placed drive, its vehicle sheet and the authored road contacts.
   * @returns The prepared ground history or the first contact or material refusal.
   * @see AutoMovieEngineGroundImprint.prepare
   * @evidence contracts/development/common.md#meaningful-documentation Defines the posed wheel, original ground, load, film clock and persistent mark.
   * @evidence contracts/development/implementation.md#principled-implementation Uses the lowest point of the posed circular tread, and delegates ground deformation to the Engine.
   * @evidence contracts/development/implementation.md#efficient-algorithms Binds selected wheels once and shares one placed link read per loaded start second.
   */
  export function imprint<Link extends string>(
    props: IImprint<Link>,
  ): ReturnType<typeof AutoMovieEngineGroundImprint.prepare> {
    return prepareVehicleImprint(props);
  }

  /**
   * Trail a towed vehicle behind the entity that draws it: a cart behind a
   * horse, a trailer behind a car, a limber behind a gun team.
   *
   * The coupling stays on the leader's `site` and every axle rolls without
   * sideways slip, so the drawbar swings toward the site's path as a tractrix
   * (the engine's closed form on a straight or an arc,
   * `AutoMovieEngineMotionVehicle.tow`), integrated behind a leader on any
   * path. A two-wheeled cart pitches about its axle to keep the coupling on a
   * site that rises or falls; a four-wheeled wagon's front axle turns on its
   * pivot with the drawbar, and a drawbar hinge, when the sheet names one,
   * takes up the site's height. Each wheel spins by its own path over its
   * radius. The vehicle starts straight behind the leader at `from` and holds
   * its last pose after `to`; the ground under it is the height of the leader's
   * root origin.
   *
   * @example
   *   const result = AutoMovieMotionVehicle.tow({
   *     entity: AutoMovieEngineEntity.fromModel(cart),
   *     vehicle: AutoMovieArchetypeCart.towed(cart),
   *     leader: AutoMovieEngineEntity.reader(horsePlan),
   *     site: "hitch",
   *     from: 0,
   *     to: 12,
   *   });
   *   if (result.success) result.plan.pose(6);
   *
   * @param props The towed entity, its sheet, the leader, its site and the
   *   window.
   * @returns The towed vehicle's plan, or the first refusal: a sheet link the
   *   rig lacks or of the wrong joint type; a window that ends before it
   *   begins; a coupling not ahead of its axle or a front pivot not ahead of
   *   the rear axle; a site higher or lower above the ground than the drawbar
   *   reaches; or a path that turns the front axle past its lock.
   */
  export function tow<Link extends string>(
    props: IAutoMovieMotionVehicleDrive.ITowProps<Link>,
  ): IAutoMovieMotionVehicleDrive.IResult<Link> {
    const sheet: IAutoMovieVehicle.ITowed<Link> = props.vehicle;
    const front: IAutoMovieVehicle.ITowedFront<Link> | undefined = sheet.front;
    const linked: IAutoMovieMotionVehicleDriveFailure | null =
      vehicleAdmission.links(props.entity, roles(sheet));
    if (linked !== null) return linked;
    if (!(props.end > props.start))
      return refuse(
        "end",
        props.end,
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
    function place(link: Link): number {
      return props.entity.rig.bones.findIndex(
        (bone: IAutoMovieEntity<Link>["rig"]["bones"][number]): boolean =>
          bone.bone === link,
      );
    }

    // The leader's site, its ground (the root's origin) and their velocities.
    const scope: IAutoMovieMotionEntityReader.IScope = {
      actor: props.leader.entity,
      reader: (): IAutoMovieMotionEntityReader => props.leader,
    };
    const hitchFrame: (t: number) => IAutoMovieRigidTransform =
      props.leader.site(props.site);
    function hitch(t: number): IAutoMovieVector3 {
      return hitchFrame(t).position;
    }
    function ground(t: number): number {
      return props.leader.root(t).position.y;
    }
    const siteTarget = {
      type: "site",
      entity: props.leader.entity,
      site: props.site,
    } as const;
    const rootTarget = {
      type: "root",
      entity: props.leader.entity,
    } as const;
    const siteRate: ReturnType<
      ReturnType<typeof AutoMovieEngineMotionFrame.prepareSample>
    > = AutoMovieEngineMotionFrame.prepareSample(scope, siteTarget)(siteTarget);
    const rootRate: ReturnType<
      ReturnType<typeof AutoMovieEngineMotionFrame.prepareSample>
    > = AutoMovieEngineMotionFrame.prepareSample(scope, rootTarget)(rootTarget);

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
    const frames = vehicleWheels.restFrames(props.entity);
    const headings: number = front === undefined ? 1 : 2;
    const rear: readonly IWheelOffset<Link>[] = sheet.wheels.map(
      (wheel: IAutoMovieVehicle.IWheel<Link>, i: number): IWheelOffset<Link> => {
        const at: number = place(wheel.spin);
        return {
          wheel,
          offset: frames[at]!.translation.x - sheet.axle.x,
          travel: vehicleWheels.prepareTravel(props.entity.rig.bones[at]!.joint),
          slot: headings + i,
        };
      },
    );
    const fore: readonly IWheelOffset<Link>[] = (front?.wheels ?? []).map(
      (wheel: IAutoMovieVehicle.IWheel<Link>, i: number): IWheelOffset<Link> => {
        const at: number = place(wheel.spin);
        return {
          wheel,
          offset: frames[at]!.translation.x - pivot.x,
          travel: vehicleWheels.prepareTravel(props.entity.rig.bones[at]!.joint),
          slot: headings + rear.length + i,
        };
      },
    );
    const wheels: readonly IWheelOffset<Link>[] = [...rear, ...fore];
    // The drawbar hinge's axis in the root's frame: its sign along `X` says
    // which way a positive value lifts the coupling.
    const hinge: number =
      front?.pitch === undefined
        ? 1
        : Math.sign(
            AutoMovieEngineQuaternion.rotateVector(
              frames[place(front.pitch)]!.rotation,
              axis(props.entity.rig.bones[place(front.pitch)]!.joint),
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
      props.leader.root(props.start).rotation,
      { x: 0, y: 0, z: 1 },
    );
    const yaw: number = Math.atan2(start.x, start.z);
    const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
        f: (
          t: number,
          x: readonly number[],
        ): IAutoMovieIntegrateMotionTrajectory.IRate => {
          const v: IAutoMovieVector3 = siteRate(t).velocity;
          const rise: number = rootRate(t).velocity.y;
          const lifted: ILift = lift(hitch(t).y, ground(t));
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
        start: props.start,
        end: props.end,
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

    const heading: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const pitching: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    function pose(time: number): IAutoMovieMotionPose<Link> {
      const t: number = Math.min(props.end, Math.max(props.start, time));
      const x: readonly number[] = trajectory.at(t).x;
      const point: IAutoMovieVector3 = hitch(t);
      const floor: number = ground(t);
      const lifted: ILift = lift(point.y, floor);
      const theta: number = x[0]!;
      const phi: number = front === undefined ? theta : x[1]!;
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        heading(phi * DEGREES),
        pitching(front === undefined ? lifted.pitch * DEGREES : 0),
      );
      const world: IAutoMovieVector3 = {
        x: point.x - Math.sin(theta) * lifted.reach,
        y: floor + pivot.y,
        z: point.z - Math.cos(theta) * lifted.reach,
      };
      const travels: Partial<Record<Link, number>> = {};
      for (const each of wheels)
        travels[each.wheel.spin] = each.travel(
          (x[each.slot]! / each.wheel.radius) * DEGREES,
        );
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
      start: props.start,
      end: props.end,
      pose,
      rate: (): null => null,
      cycles: [],
      instants: [],
    };
    return { success: true, plan };
  }
}

/*
 * Admit a ride's links and prepare its variant.
 */
function prepare<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
): vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const linked: IAutoMovieMotionVehicleDriveFailure | null =
    vehicleAdmission.links(props.entity, vehicleRoles(props.vehicle));
  if (linked !== null) return linked;
  switch (props.vehicle.type) {
    case "ackermann":
      return driveAckermann(props, props.vehicle);
    case "differential":
      return driveDifferential(props, props.vehicle);
    case "two-wheel":
      return driveTwoWheel(props, props.vehicle);
    case "tracked":
      return driveTracked(props, props.vehicle);
    case "hull":
      return driveHull(props, props.vehicle);
  }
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

  /* Its spin joint's value for an unwrapped angle, degrees. */
  travel: (degrees: number) => number;

  /* Where its roll stands among the integrated values. */
  slot: number;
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
