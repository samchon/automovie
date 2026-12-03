import {
  AutoMovieEngineConvexFracture,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionBallistic,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionProfile,
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEnginePhysicalProp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineWind,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRigReader,
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionHumanBilliards,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBowling,
  IAutoMovieMotionHumanPrecisionDeck,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSheath,
  IAutoMovieMotionHumanWaterPolo,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import { bakeDeck } from "./internal/bakeDeck";
import { bindEntityRootMotion } from "./internal/bindEntityRootMotion";
import { hangProp } from "./internal/hangProp";
import { prepareMonotoneInverse } from "./internal/prepareMonotoneInverse";
import { prepareVegetationPose } from "./internal/prepareVegetationPose";
import { readGoals } from "./internal/readGoals";
import { readPocketed } from "./internal/readPocketed";
import { readToppled } from "./internal/readToppled";
import { sheatheProp } from "./internal/sheatheProp";

/**
 * Prop laws: an entity's own joint movements, such as a door shutting on its
 * closer, a lid lifted, a trebuchet's arm swinging when its pin is pulled or a
 * cannon's barrel recoiling, as the entity's pose over film seconds.
 *
 * Every move is one of the engine's closed profiles
 * (`AutoMovieEngineMotionProfile`): minimum-jerk for a part moved by hand
 * (Flash and Hogan 1985), trapezoid or jerk-limited for a driven part, a
 * critically damped closer, or an exact pendulum at any amplitude by the Jacobi
 * elliptic functions.
 */
export namespace AutoMovieMotionProp {
  /** A rigid entity and the physical inputs for moving its root. */
  export interface IRootMotion<Link extends string, Motion> {
    /** The displayed prop, placed by the physical plan's root frame. */
    entity: IAutoMovieEntity<Link>;

    /** The selected kernel's inputs on the film clock. */
    motion: Motion;
  }

  /** A placed prop plan or the physical kernel's original refusal. */
  export type IRootResult<Link extends string> =
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind>;

  /**
   * A convex prop hull and the sites that partition it in model metres.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Both inputs use the source entity's model origin and metre scale.
   * @evidence contracts/development/design.md#principled-representation The Engine admits positive-volume hulls and distinct sites in their closed interior.
   * @evidence contracts/development/design.md#minimal-and-owned-surface The two arrays are the existing convex fracture kernel's geometry inputs.
   */
  export interface IFractureGeometry {
    /** Points defining the closed convex source hull. */
    corners: readonly IAutoMovieVector3[];

    /** At least two distinct sites inside or on the hull, in piece order. */
    sites: readonly IAutoMovieVector3[];
  }

  /**
   * A rigid source, the authored film cue and its model-space partition.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The prepared source supplies the model placement at the authored film cue.
   * @evidence contracts/development/design.md#principled-representation Preparation checks one fixed root and an in-range cue before partitioning.
   * @evidence contracts/development/design.md#minimal-and-owned-surface The public entity plan supplies the pose and its clock without a separate carrier callback.
   */
  export interface IFracture<Link extends string> {
    /** The placed prop's existing entity plan, with one fixed root link. */
    source: IAutoMovieMotionEntityPlan<Link>;

    /** The fracture cue in film seconds, within the source plan. */
    time: number;

    /** The source geometry in its model frame. */
    geometry: IFractureGeometry;
  }

  /**
   * Rigid shard meshes under one frozen world placement.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Local piece meshes share the source's cue-time world frame.
   * @evidence contracts/development/design.md#principled-representation Engine shards retain the corresponding site ordinal and stay in the convex hull frame.
   * @evidence contracts/development/design.md#minimal-and-owned-surface One placement suffices because all shards use the same model frame.
   */
  export interface IFracturePlacement {
    /** The world placement captured from the source at the fracture cue. */
    readonly frame: IAutoMovieRigidTransform;

    /** The closed piece meshes in the shared model frame, in site order. */
    readonly shards: readonly AutoMovieEngineConvexFracture.IShard[];
  }

  /**
   * An authored replacement read on the film clock.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The authored cue belongs to the pieces, which hold their placement thereafter.
   * @evidence contracts/development/design.md#principled-representation The nullable sample lets the caller retain the intact source until the cue.
   * @evidence contracts/development/design.md#minimal-and-owned-surface The cue uses the existing entity instant and the sample adds only the replacement geometry and its placement.
   */
  export interface IFracturePlan {
    /** The `fracture` cue in film seconds. */
    readonly instant: Readonly<IAutoMovieMotionEntityPlan.IInstant>;

    /** Read the held replacement at or after `instant`, or null before. */
    at(t: number): IFracturePlacement | null;
  }

  /**
   * A prepared fracture released from rest above a level floor.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Uses a film-second end and world-metre floor height.
   * @evidence contracts/development/design.md#principled-representation Preparation requires a placed source and a forward finite span. Each command admits only the floor contacts it can display.
   * @evidence contracts/development/design.md#minimal-and-owned-surface The prepared fracture supplies the cue and geometry. Gravity and orientation need no separate input.
   */
  export interface IFractureFall {
    /** The captured pieces and their pose at the fracture cue. */
    source: IFracturePlan;

    /** The closing film second of the requested span, after the cue. */
    end: number;

    /** Height of the level floor in world metres. */
    floor: number;
  }

  /**
   * The unchanged local shards at their falling world pose and velocity.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The one world-space rate accompanies the common rigid placement.
   * @evidence contracts/development/design.md#principled-representation Fixed attitude and common translation preserve the captured local shard frame.
   * @evidence contracts/development/design.md#minimal-and-owned-surface The placement reuses the existing frame and mesh record and adds one rate.
   */
  export interface IFractureFallPlacement extends IFracturePlacement {
    /** Shared translation rate in world metres per second. */
    readonly velocity: IAutoMovieVector3;
  }

  /**
   * The film-readable fall of an already partitioned prop.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The endpoints and read use film seconds. Before release there is no replacement.
   * @evidence contracts/development/design.md#principled-representation The closing instant retains its incoming rate. Later reads hold the closing pose at rest.
   * @evidence contracts/development/design.md#minimal-and-owned-surface One interval and one sample place all the existing shards.
   */
  export interface IFractureFallPlan {
    /** The fracture and release cue on the film clock. */
    readonly instant: Readonly<IAutoMovieMotionEntityPlan.IInstant>;

    /** The last flight sample, including its incoming velocity. */
    readonly end: number;

    /** Null before the cue. After `end`, hold the last pose at rest. */
    at(t: number): IFractureFallPlacement | null;
  }

  /** A prepared fracture and the authored horizontal rate of each piece. */
  export interface IFractureSeparation extends IFractureFall {
    /** World X and Z rates in metres per second, in fracture site order. */
    readonly velocities: readonly Readonly<
      Pick<IAutoMovieVector3, "x" | "z">
    >[];
  }

  /** An unchanged local shard at its own world pose and velocity. */
  export interface IFracturePiecePlacement extends Pick<
    IFractureFallPlacement,
    "frame" | "velocity"
  > {
    /** The local mesh and its original site ordinal. */
    readonly shard: AutoMovieEngineConvexFracture.IShard;
  }

  /** A film reader for the separate trajectories of the staged pieces. */
  export interface IFractureSeparationPlan extends Pick<
    IFractureFallPlan,
    "instant" | "end"
  > {
    /** Read the pieces in site order, or null before the cue. */
    at(t: number): readonly IFracturePiecePlacement[] | null;
  }

  /** Film timing and piece poses for an inelastic drop onto a level floor. */
  export interface IFractureSettlePlan extends Pick<
    IFractureSeparationPlan,
    "instant" | "at"
  > {
    /** The closing film second of the requested span. */
    readonly end: number;

    /** Each piece's first floor-contact cue, in fracture site order. */
    readonly contacts: readonly Readonly<IAutoMovieMotionEntityPlan.IInstant>[];
  }

  /**
   * Replace a convex set prop with its prepared pieces at a film cue.
   *
   * Supply the hull in the entity's model frame. The pieces appear at the
   * source's displayed placement at `time` and keep that world placement.
   * Keep the intact prop visible while the replacement reader returns null.
   *
   * @param props The rigid entity plan, the cue and the ordered local sites.
   * @returns The placed replacement or a typed cue, entity or geometry refusal.
   * @see AutoMovieEngineConvexFracture.partition
   * @evidence contracts/development/common.md#meaningful-documentation The signature and cue document the source frame, time and intact boundary.
   * @evidence contracts/development/implementation.md#principled-implementation The Engine partitions the convex hull in model metres; its site order and pieces are unchanged by one rigid world transform.
   * @evidence contracts/development/implementation.md#efficient-algorithms Preparation partitions once and samples the source once. The time reader only selects the captured replacement.
   */
  export function fracture<Link extends string>(
    props: IFracture<Link>,
  ):
    | IAutoMovieMotionPreparationSuccess<IFracturePlan>
    | IAutoMovieEngineRefusal<"time" | "entity" | "geometry"> {
    const { source, time, geometry }: IFracture<Link> = props;
    if (!Number.isFinite(time) || time < source.start || time > source.end)
      return {
        success: false,
        type: "time",
        axis: "time",
        value: time,
        feasible: {
          type: "range",
          minimum: source.start,
          maximum: source.end === Infinity ? null : source.end,
          unit: "s",
        },
        fix: "Give a finite film second within the source plan.",
      };
    const bones: IAutoMovieEntity<Link>["rig"]["bones"] =
      source.entity.rig.bones;
    if (
      bones.length !== 1 ||
      bones[0]!.parent !== null ||
      bones[0]!.joint.type !== "fixed"
    )
      return {
        success: false,
        type: "entity",
        axis: "source.entity.rig",
        value: bones.length,
        feasible: null,
        fix: "Use an entity with one fixed root link.",
      };
    if (geometry.sites.length < 2)
      return {
        success: false,
        type: "geometry",
        axis: "geometry.sites",
        value: geometry.sites.length,
        feasible: { type: "range", minimum: 2, maximum: null, unit: "" },
        fix: "Give at least two distinct sites on or inside the hull.",
      };
    let shards: readonly AutoMovieEngineConvexFracture.IShard[];
    try {
      shards = AutoMovieEngineConvexFracture.partition(
        geometry.corners,
        geometry.sites,
      );
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return {
        success: false,
        type: "geometry",
        axis: "geometry",
        value: geometry.corners.length,
        feasible: null,
        fix: error.message,
      };
    }
    const { position, rotation }: IAutoMovieRigidTransform =
      source.pose(time).root;
    const placed: IFracturePlacement = {
      frame: { position: { ...position }, rotation: { ...rotation } },
      shards,
    };
    return {
      success: true,
      value: {
        instant: { name: "fracture", time },
        at: (t: number): IFracturePlacement | null => (t < time ? null : placed),
      },
    };
  }

  /**
   * Drop the staged pieces vertically from the fracture cue.
   *
   * All pieces start at the displayed fracture pose, from rest, with their
   * rotations fixed. They share the same displacement under standard gravity,
   * so their local arrangement stays fixed. The lowest rotated vertex must
   * clear the level floor from release until `end`. It may touch the floor
   * at `end`; any further descent or response needs its own action.
   *
   * @param props The prepared fracture, the film-second end and the floor height.
   * @returns The fall reader or a typed source, span, floor or Engine refusal.
   * @see AutoMovieEngineMotionBallistic.prepareFlight
   * @see AutoMovieEnginePhysicalProjectile.firstPlaneContact
   * @evidence contracts/development/common.md#meaningful-documentation Names the film clock, from-rest release, fixed orientation, floor and endpoint behavior.
   * @evidence contracts/development/implementation.md#principled-implementation Common vertical translation preserves geometry and its lowest rotated offset. The Engine's half-open plane query certifies the interval.
   * @evidence contracts/development/implementation.md#efficient-algorithms Preparation reads one capture, reduces its vertices once and prepares one leg; sampling only reads that leg and returns shared meshes.
   */
  export function fractureFall(
    props: IFractureFall,
  ):
    | IAutoMovieMotionPreparationSuccess<IFractureFallPlan>
    | IAutoMovieEngineRefusal<
        | "source"
        | "floor"
        | AutoMovieEngineMotionBallistic.FlightLegRefusal
        | AutoMovieEnginePhysicalProjectile.PlaneContactRefusal
      > {
    const prepared: ReturnType<typeof prepareFractureSupport> =
      prepareFractureSupport(props);
    if (!prepared.success) return prepared;
    const { instant, scope, shards, floor }: IFractureSupport = prepared.value;
    const { start, end }: typeof scope = scope;
    const flight: ReturnType<typeof prepareFractureLeg> = prepareFractureLeg(
      prepared.value,
      { x: 0, y: 0, z: 0 },
    );
    if (!flight.success) return flight;
    const clear: ReturnType<typeof checkFractureFloor> = checkFractureFloor(
      flight.value,
      floor,
    );
    if (!clear.success) return clear;
    return {
      success: true,
      value: {
        instant,
        end,
        at: (t: number): IFractureFallPlacement | null => {
          if (t < start) return null;
          const {
            position,
            rotation,
            velocity,
          }: AutoMovieEngineMotionBallistic.IFlightLegState = flight.value.at(
            t > end ? Infinity : t - start,
          );
          return { frame: { position, rotation: rotation! }, shards, velocity };
        },
      },
    };
  }

  /**
   * Send the staged pieces along separately authored horizontal paths.
   *
   * Each piece starts at the captured fracture pose with its own horizontal
   * rate and zero vertical rate. Standard gravity acts with fixed attitudes
   * through `end`. The level floor must stay clear until then. Read the
   * incoming rates at `end` and the held poses afterward. Choose outgoing
   * rates that separate the pieces. The floor is the sole collider checked.
   *
   * @param props The prepared fracture, the film span, floor and world rates.
   * @returns The piece trajectories or a typed source, span, floor, rate count or Engine refusal.
   * @see AutoMovieEngineMotionBallistic.prepareFlight
   * @see AutoMovieEnginePhysicalProjectile.firstPlaneContact
   */
  export function fractureSeparate(
    props: IFractureSeparation,
  ):
    | IAutoMovieMotionPreparationSuccess<IFractureSeparationPlan>
    | IAutoMovieEngineRefusal<
        | "source"
        | "floor"
        | "velocity-count"
        | AutoMovieEngineMotionBallistic.FlightLegRefusal
        | AutoMovieEnginePhysicalProjectile.PlaneContactRefusal
      > {
    const prepared: ReturnType<typeof prepareFractureSupport> =
      prepareFractureSupport(props);
    if (!prepared.success) return prepared;
    const { instant, scope, shards, floor }: IFractureSupport = prepared.value;
    const { start, end }: typeof scope = scope;
    const { velocities }: IFractureSeparation = props;
    if (velocities.length !== shards.length)
      return {
        success: false,
        type: "velocity-count",
        axis: "velocities.length",
        value: velocities.length,
        feasible: {
          type: "range",
          minimum: shards.length,
          maximum: shards.length,
          unit: "",
        },
        fix: "Give one horizontal world rate per fracture site, in site order.",
      };

    const flights: AutoMovieEngineMotionBallistic.IFlightLeg[] = [];
    for (const { x, z } of velocities) {
      const flight: ReturnType<typeof prepareFractureLeg> = prepareFractureLeg(
        prepared.value,
        { x, y: 0, z },
      );
      if (!flight.success) return flight;
      flights.push(flight.value);
    }
    const clear: ReturnType<typeof checkFractureFloor> = checkFractureFloor(
      flights[0]!,
      floor,
    );
    if (!clear.success) return clear;
    return {
      success: true,
      value: {
        instant,
        end,
        at: (t: number): readonly IFracturePiecePlacement[] | null => {
          if (t < start) return null;
          const elapsed: number = t > end ? Infinity : t - start;
          return flights.map(
            (
              flight: AutoMovieEngineMotionBallistic.IFlightLeg,
              index: number,
            ): IFracturePiecePlacement => {
              const {
                position,
                rotation,
                velocity,
              }: AutoMovieEngineMotionBallistic.IFlightLegState =
                flight.at(elapsed);
              return {
                frame: { position, rotation: rotation! },
                shard: shards[index]!,
                velocity,
              };
            },
          );
        },
      },
    };
  }

  /**
   * Drop the staged pieces from rest and hold each one at its floor contact.
   *
   * The pieces fall vertically under standard gravity with fixed attitudes.
   * Each comes to rest at the first contact of its lowest vertex with the
   * level floor, including a touch at release or at the closing second.
   * Preparation refuses a piece that begins through the floor or has not
   * reached it by `end`. The floor is the sole collider.
   *
   * @param props The prepared fracture, closing film second and floor height.
   * @returns The piece trajectories and their contact cues, or a typed refusal.
   * @see AutoMovieEngineMotionBallistic.prepareFlight
   * @see AutoMovieEnginePhysicalProjectile.firstPlaneContact
   */
  export function fractureSettle(
    props: IFractureFall,
  ):
    | IAutoMovieMotionPreparationSuccess<IFractureSettlePlan>
    | IAutoMovieEngineRefusal<
        | "source"
        | "floor"
        | AutoMovieEngineMotionBallistic.FlightLegRefusal
        | AutoMovieEnginePhysicalProjectile.PlaneContactRefusal
      > {
    const prepared: ReturnType<typeof prepareFractureCapture> =
      prepareFractureCapture(props);
    if (!prepared.success) return prepared;
    const { instant, scope, shards, frame }: IFractureCapture = prepared.value;
    const { start, end }: IAutoMovieMotionInterval = scope;
    const flight: ReturnType<typeof prepareFractureLeg> = prepareFractureLeg(
      prepared.value,
      { x: 0, y: 0, z: 0 },
    );
    if (!flight.success) return flight;
    const leg: AutoMovieEngineMotionBallistic.IFlightLeg = flight.value;
    const rotation: IAutoMovieRigidTransform["rotation"] = {
      ...frame.rotation,
    };
    const landings: IFractureLanding[] = [];
    const contacts: Readonly<IAutoMovieMotionEntityPlan.IInstant>[] = [];
    let last: number = start;
    for (const shard of shards) {
      const height: number = props.floor - fractureBottom(shard, rotation);
      const floor: ReturnType<typeof prepareFractureFloor> = prepareFractureFloor(
        height,
        props.floor,
      );
      if (!floor.success) return floor;
      const contact: ReturnType<
        typeof AutoMovieEnginePhysicalProjectile.firstPlaneContact
      > = AutoMovieEnginePhysicalProjectile.firstPlaneContact(
        leg,
        [floor.value],
        {
          window: leg.interval,
          includeEnd: true,
        },
      );
      if (!contact.success) return contact;
      if (contact.value === null)
        return {
          success: false,
          type: "floor",
          axis: "end",
          value: end,
          feasible: null,
          fix: `End the drop at or after piece ${shard.site} reaches the floor.`,
        };
      if (contact.value.type === "overlap")
        return {
          success: false,
          type: "floor",
          axis: "floor",
          value: start,
          feasible: null,
          fix: `Place piece ${shard.site} on or above the floor at the fracture cue.`,
        };
      const elapsed: number = contact.value.time;
      const time: number = elapsed === leg.interval.end ? end : start + elapsed;
      if ((elapsed > 0 && time <= start) || time > end)
        return {
          success: false,
          type: "resolution",
          axis: "source.instant",
          value: time,
          feasible: null,
          fix: "Use a film clock that can represent the contact within the drop.",
        };
      landings.push({ shard, time, height });
      contacts.push(Object.freeze({ name: "floor-contact", time }));
      last = Math.max(last, time);
    }
    const { x, z }: Readonly<IAutoMovieVector3> = leg.origin;
    return {
      success: true,
      value: {
        instant,
        end,
        contacts: Object.freeze(contacts),
        at: (t: number): readonly IFracturePiecePlacement[] | null => {
          if (t < start) return null;
          const falling: AutoMovieEngineMotionBallistic.IFlightLegState | null =
            t < last ? leg.at(t - start) : null;
          return landings.map(
            ({ shard, time, height }): IFracturePiecePlacement => {
              const moving: AutoMovieEngineMotionBallistic.IFlightLegState | null =
                t < time ? falling : null;
              // Rounding near the cue cannot move a sample past its support.
              const y: number =
                moving === null ? height : Math.max(height, moving.position.y);
              return {
                shard,
                frame: { position: { x, y, z }, rotation: { ...rotation } },
                velocity:
                  moving === null ? { x: 0, y: 0, z: 0 } : { ...moving.velocity },
              };
            },
          );
        },
      },
    };
  }

  /**
   * Stage a rolling ball, barrel or wheel over its declared support.
   *
   * The prop origin is at the roll centre. The physical plan supplies any
   * `rolling` and `rest` cues and holds the final pose after its end.
   *
   * @param props The entity and the centre, surface and release inputs.
   * @returns The entity plan or the unchanged support or roll refusal.
   * @see AutoMovieEnginePhysicalProp.roll
   */
  export function roll<Link extends string>(
    props: IRootMotion<Link, AutoMovieEnginePhysicalProp.IRoll>,
  ): IRootResult<Link> {
    const roll: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
      AutoMovieEnginePhysicalProp.roll(props.motion);
    return roll.success ? bindEntityRootMotion(props.entity, roll.value) : roll;
  }

  /**
   * Stage a released prop sliding along a plane with its orientation held.
   *
   * The movement publishes `rest` if the prop comes to a permanent stop.
   * The plan keeps that endpoint, including when it falls outside the
   * requested slide window.
   *
   * @param props The entity and the release frame, velocity and surface.
   * @returns The entity plan or the unchanged slide refusal.
   * @see AutoMovieEnginePhysicalProp.slide
   */
  export function slide<Link extends string>(
    props: IRootMotion<Link, AutoMovieEnginePhysicalProp.ISlide>,
  ): IRootResult<Link> {
    const slide: ReturnType<typeof AutoMovieEnginePhysicalProp.slide> =
      AutoMovieEnginePhysicalProp.slide(props.motion);
    return slide.success
      ? bindEntityRootMotion(props.entity, slide.value)
      : slide;
  }

  /**
   * Stage a coin or disc precessing on its rim.
   *
   * Place the prop's centre at its rig origin and align its disc axis with
   * local +Y. The physical plan publishes `flat` when the disc settles.
   *
   * @param props The entity and its disc, tilt and support inputs.
   * @returns The entity plan or the unchanged spin-down refusal.
   * @see AutoMovieEnginePhysicalProp.spinDown
   */
  export function spinDown<Link extends string>(
    props: IRootMotion<Link, AutoMovieEnginePhysicalProp.ISpinDown>,
  ): IRootResult<Link> {
    const spin: ReturnType<typeof AutoMovieEnginePhysicalProp.spinDown> =
      AutoMovieEnginePhysicalProp.spinDown(props.motion);
    return spin.success ? bindEntityRootMotion(props.entity, spin.value) : spin;
  }

  /**
   * Stage a leaf, card or sheet of paper falling from a release frame.
   *
   * Align the chord with local +X and the span with +Z. The generated
   * `landing` cue marks the first ground contact and the end of the descent.
   *
   * @param props The entity and the plate, release and air inputs.
   * @returns The entity plan or the unchanged flutter refusal.
   * @see AutoMovieEnginePhysicalProp.flutter
   */
  export function flutter<Link extends string>(
    props: IRootMotion<Link, AutoMovieEnginePhysicalProp.IFlutter>,
  ): IRootResult<Link> {
    const fall: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
      AutoMovieEnginePhysicalProp.flutter(props.motion);
    return fall.success ? bindEntityRootMotion(props.entity, fall.value) : fall;
  }

  /** A falling plate-shaped prop in the shot's authored wind. */
  export interface IWindFlutter<Link extends string> extends IRootMotion<
    Link,
    Omit<AutoMovieEnginePhysicalProp.IFlutter, "wind">
  > {
    /** The world wind, with optional shear and seeded gusts. */
    wind: IAutoMovieWind;
  }

  /**
   * Stage a falling leaf, card or sheet in the shot's wind field.
   *
   * Prepare the wind once and use its world position and film-second reader
   * throughout the fall. The displayed plan retains the fall's `landing` cue.
   *
   * @param props The entity, plate and release, and the shot's wind.
   * @returns The plan or the original wind or fall refusal.
   * @see AutoMovieEngineWind.prepare
   * @see flutter
   */
  export function flutterInWind<Link extends string>(
    props: IWindFlutter<Link>,
  ): IRootResult<Link> | IAutoMovieEngineRefusal<AutoMovieEngineWind.RefusalKind> {
    const { entity, motion, wind }: IWindFlutter<Link> = props;
    const field: ReturnType<typeof AutoMovieEngineWind.prepare> =
      AutoMovieEngineWind.prepare(wind);
    return field.success
      ? flutter({ entity, motion: { ...motion, wind: field.value.at } })
      : field;
  }

  /** One branch placed in the wind on the film clock. */
  export interface IVegetation {
    /** The branch's world placement and material. */
    branch: AutoMovieEngineWind.IBranch;

    /** The mean wind and any shear or seeded gusts for the shot. */
    wind: IAutoMovieWind;
  }

  /**
   * Stage a branch, stalk or blade of grass bending in the shot's wind.
   *
   * Read the result in film seconds. It supplies the world bend axis,
   * the tip offset in metres and the local turn in degrees at any fraction
   * of the branch length. Reuse the wind seed for adjoining shots.
   *
   * @param props The placed branch and the shot's wind.
   * @returns The prepared bend or the original wind or branch refusal.
   * @see AutoMovieEngineWind.prepare
   * @see AutoMovieEngineWind.sway
   */
  export function vegetation(
    props: IVegetation,
  ): ReturnType<typeof AutoMovieEngineWind.sway> {
    const wind: ReturnType<typeof AutoMovieEngineWind.prepare> =
      AutoMovieEngineWind.prepare(props.wind);
    return wind.success
      ? AutoMovieEngineWind.sway(props.branch, wind.value)
      : wind;
  }

  /**
   * The beam properties and rig link of a rigid branch growing along link +Y.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the local direction and the link's ownership of the beam's rest frame.
   * @evidence contracts/development/design.md#principled-representation A rig link identifies the hinge and its world rest frame. The Engine admits the remaining beam properties.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Reuses the Engine beam properties without separately authoring the rig's origin or direction.
   */
  export interface IVegetationHinge<Link extends string> {
    /** The uncoupled branch hinge, with no interlock. */
    link: Link;

    /** Beam properties. Rest placement and direction come from the link. */
    branch: Omit<AutoMovieEngineWind.IBranch, "base" | "direction">;
  }

  /**
   * A placed entity with one hinge carrying a branch along the link's +Y.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the fixed placement, branch material and the film window in seconds.
   * @evidence contracts/development/design.md#principled-representation The posed hinge supplies the beam's rest origin and direction.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Derives world placement from the rig without a separate branch transform.
   */
  export interface IVegetationPose<
    Link extends string,
  > extends IVegetationHinge<Link> {
    /** The entity, with all other joints fixed. */
    entity: IAutoMovieEntity<Link>;

    /** The entity's fixed world placement. */
    placement: IAutoMovieRigidTransform;

    /** The shot's wind, sampled at the branch's rest midpoint. */
    wind: IAutoMovieWind;

    /** Start of the bend on the film clock. */
    start: number;

    /** End of the bend on the film clock. */
    end: number;
  }

  /**
   * Pose a rigid branch link using the prepared bend's tip direction.
   *
   * The hinge has to align with either direction of the world bend axis
   * within the film angular resolution. The root holds its supplied frame.
   * The plan holds the first and last joint values outside the film window.
   * The link shows the tip tangent as a rotation about the branch's fixed
   * base. Use {@link vegetation} for the beam's curved tip displacement.
   *
   * @param props The fixed entity placement, one hinge, material, wind and window.
   * @returns The articulated plan or a refusal for its clock, hinge, branch or wind.
   * @throws {RangeError} If the entity rig or its rigid placement is malformed.
   * @see AutoMovieEngineWind.sway
   * @mechanics delegated
   * @evidence contracts/development/common.md#meaningful-documentation Names the angular fit, fixed root, boundary ownership and the rigid link's tip-tangent representation.
   * @evidence contracts/development/implementation.md#principled-implementation Maps the Engine's signed tip turn to the admitted hinge axis in the displayed rig.
   * @evidence contracts/development/implementation.md#efficient-algorithms Binds the rest frame, axis sign, wind response and held ends once.
   */
  export function vegetationPose<Link extends string>(
    props: IVegetationPose<Link>,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<
        AutoMovieEngineWind.RefusalKind | "hinge" | "clock"
      > {
    return prepareVegetationPose<Link>(props, [props]);
  }

  /**
   * A fixed entity with two or more independent branches on one film window.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the shared wind, world placement and film window, and the required common parent.
   * @evidence contracts/development/design.md#principled-representation The tuple requires two or more requests. Preparation verifies distinct hinges with one parent and fixed remaining joints.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Reuses the single-branch geometry, wind, placement and clock contracts.
   */
  export interface IVegetationSiblingPose<
    Link extends string,
  > extends Omit<IVegetationPose<Link>, "link" | "branch"> {
    /** Distinct hinges of the same fixed parent. All other joints are fixed. */
    branches: readonly [
      IVegetationHinge<Link>,
      IVegetationHinge<Link>,
      ...IVegetationHinge<Link>[],
    ];
  }

  /**
   * Pose sibling branch hinges in one fixed entity and one shot wind field.
   *
   * Each hinge follows the beam's tip tangent at its own world rest placement.
   * All joint travels share the film clock and hold their boundary values
   * outside it. The link-addressed channels follow Godot 7c97c297,
   * `scene/resources/animation.cpp`, `Animation::track_set_path`.
   *
   * @param props The fixed placement, sibling hinges, wind and film window.
   * @returns The articulated plan or a refusal for its clock, wind, beam,
   *   duplicate link, different parent or inadmissible hinge.
   * @throws {RangeError} If the entity rig or its rigid placement is malformed.
   * @see vegetationPose
   * @mechanics delegated
   * @evidence contracts/development/common.md#meaningful-documentation Specifies independent link travels, their shared clock and held endpoints.
   * @evidence contracts/development/implementation.md#principled-implementation Requires sibling hinges on a fixed parent and applies each branch's signed world-wind response through its own joint.
   * @evidence contracts/development/implementation.md#efficient-algorithms Reads the required rest frames together and binds every branch to the same prepared wind field.
   */
  export function vegetationSiblingPose<Link extends string>(
    props: IVegetationSiblingPose<Link>,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<
        | AutoMovieEngineWind.RefusalKind
        | "hinge"
        | "clock"
        | "duplicate"
        | "non-sibling"
      > {
    return prepareVegetationPose<Link>(props, props.branches);
  }

  /**
   * Plan an entity's own joint movements.
   *
   * A link's value is its latest-begun track's profile at the second, with ties
   * going to the last authored track. It holds the first track's first value
   * before any track begins. A link with no track is absent from the pose. Each
   * pendulum track publishes a `swing:<link>` cycle at its exact period. A
   * track's `launch` value is published as `launch:<link>` at the first second
   * the profile reaches it: within its move, or within its first half swing for
   * a pendulum. The plan runs from the earliest track's start to the latest's
   * end, infinite when a closer or pendulum never settles.
   *
   * @param props The entity, its placement and its tracks. Before planning, the
   *   rig admits every pose the tracks reach: no joint past its limit, no
   *   interlocked joint off its rest while the joint that holds it lies outside
   *   its free range (a door hinged open while its bolt is out), no coupled
   *   joint driven but through a reversible coupling. A door is opened by first
   *   turning its key and then swinging its leaf, each on its own track.
   * @returns The plan, or a refusal: no track, a link the rig lacks or that is
   *   not a revolute, continuous or prismatic joint, a track that begins before
   *   the track of its link before it ends, one that does not begin at the
   *   value that track ends at, or a pose the rig refuses, at its second.
   * @throws {Error} As `AutoMovieEngineMotionProfile.prepare` refuses a
   *   profile's own figures.
   */
  export function articulate<Link extends string>(
    props: IAutoMovieMotionProp.IArticulateProps<Link>,
  ): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
    if (props.tracks.length === 0)
      return {
        success: false,
        axis: "tracks",
        value: 0,
        feasible: { type: "range", minimum: 1, maximum: null, unit: "" },
        reason: "no joint is moved",
        fix: "give at least one track",
      };
    // Each moved link's tracks, in the order the links first appear.
    const moved: IMoved<Link>[] = [];
    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
    const cycles: IAutoMovieMotionCycle[] = [];
    for (const [i, track] of props.tracks.entries()) {
      const type: string | undefined = props.entity.rig.bones.find(
        (bone: (typeof props.entity.rig.bones)[number]): boolean =>
          bone.bone === track.link,
      )?.joint.type;
      if (
        type === undefined ||
        (type !== "revolute" && type !== "continuous" && type !== "prismatic")
      )
        return {
          success: false,
          axis: `tracks[${i}].link`,
          value: track.link,
          feasible: null,
          reason:
            type === undefined
              ? `the rig has no link ${track.link}`
              : `the link ${track.link} is a ${type} joint, not one degree of freedom`,
          fix: "name a revolute, continuous or prismatic link of the rig",
        };
      // A pendulum's one prepared plan carries its period.
      const pendulum: AutoMovieEngineMotionProfile.IPendulumPlan | undefined =
        track.profile.type === "pendulum"
          ? AutoMovieEngineMotionProfile.prepare(track.profile)
          : undefined;
      const plan: IAutoMovieMotionProfile.IPlan =
        pendulum ?? AutoMovieEngineMotionProfile.prepare(track.profile);
      const known: IMoved<Link> | undefined = moved.find(
        ({ link }: IMoved<Link>): boolean => link === track.link,
      );
      const tracks: IMoved<Link> = known ?? { link: track.link, list: [] };
      const list: IPlanned[] = tracks.list;
      const previous: IPlanned | undefined = list.at(-1);
      if (previous !== undefined) {
        const last: number = previous.plan.at(previous.plan.end).value;
        if (plan.start < previous.plan.end)
          return {
            success: false,
            axis: `tracks[${i}].profile.start`,
            value: plan.start,
            feasible: {
              type: "range",
              minimum: previous.plan.end,
              maximum: null,
              unit: "s",
            },
            reason: `the track begins before ${track.link}'s track before it ends`,
            fix: "begin each track of a link after the one before it ends",
          };
        const first: number = plan.at(plan.start).value;
        if (Math.abs(first - last) > JOIN * Math.max(1, Math.abs(last)))
          return {
            success: false,
            axis: `tracks[${i}].profile`,
            value: first,
            feasible: { type: "range", minimum: last, maximum: last, unit: "" },
            reason: `the track begins at ${first}, not where ${track.link}'s track before it ends, ${last}`,
            fix: "begin each track at the value the one before it ends at",
          };
      }
      list.push({
        start: plan.start,
        plan,
        profile: track.profile,
        period: pendulum?.period,
      });
      if (known === undefined) moved.push(tracks);
      if (pendulum !== undefined)
        cycles.push(
          AutoMovieEngineMotionCycle.prepareFromTime({
            name: `swing:${track.link}`,
            start: plan.start,
            frequency: 1 / pendulum.period,
          }),
        );
      if (track.launch !== undefined) {
        const t: number = launch(
          track.profile,
          plan,
          pendulum?.period,
          track.launch,
        );
        if (t !== Infinity)
          instants.push({ name: `launch:${track.link}`, time: t });
      }
    }
    const plans: IAutoMovieMotionProfile.IPlan[] = moved.flatMap(
      ({ list }: IMoved<Link>): IAutoMovieMotionProfile.IPlan[] =>
        list.map(
          (entry: IPlanned): IAutoMovieMotionProfile.IPlan => entry.plan,
        ),
    );
    // The track each moved link is on, found by the track starts once its list
    // is whole.
    const onTrack: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
    >[] = moved.map(({ list }: IMoved<Link>): ((t: number) => number) =>
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        list.length,
        (index: number): number => list[index]!.start,
      ),
    );
    // Each moved link's value at a second, in the order of `moved`.
    function valuesAt(t: number): number[] {
      return moved.map(({ list }: IMoved<Link>, k: number): number => {
        const chosen: IPlanned = (list[onTrack[k]!(t) - 1] ?? list[0])!;
        return chosen.plan.at(t).value;
      });
    }
    function travelsAt(t: number): Partial<Record<Link, number>> {
      const values: number[] = valuesAt(t);
      const travels: Partial<Record<Link, number>> = {};
      for (let i: number = 0; i < moved.length; ++i)
        travels[moved[i]!.link] = values[i]!;
      return travels;
    }

    // The rig admits every planned pose: no joint past its limit, no
    // interlocked joint off its rest while its holder is outside its free
    // range, no coupled joint driven but through a reversible coupling. Each
    // profile moves one way between its link's track ends, so the poses are
    // read at every track's ends and on an even grid between consecutive ones.
    const rig: IAutoMovieArticulatedRigReader<Link> =
      AutoMovieEngineKinematics.prepareArticulatedRig(props.entity.rig);
    // Where each rig bone's value stands among the moved links, or none.
    const slots: number[] = props.entity.rig.bones.map(
      (bone: (typeof props.entity.rig.bones)[number]): number =>
        moved.findIndex(({ link }: IMoved<Link>): boolean => link === bone.bone),
    );
    const whole: IAutoMovieArticulatedRigReader.IDemand = rig.demand();
    // The places of the moved links' values, in the rig's order.
    const order: number[] = slots.flatMap(
      (slot: number, at: number): number[] => slot < 0 ? [] : [at],
    );
    // The track ends once each, in time order.
    const ends: number[] = moved
      .flatMap(({ list }: IMoved<Link>): number[] =>
        list.flatMap((entry: IPlanned): number[] => [
          entry.plan.start,
          settled(entry),
        ]),
      )
      .sort((a: number, b: number): number => a - b);
    const breaks: number[] = ends.filter(
      (value: number, at: number): boolean => at === 0 || value !== ends[at - 1],
    );
    for (let k: number = 0; k < breaks.length; ++k) {
      const start: number = breaks[k]!;
      const span: { start: number; end: number } = {
        start,
        end: breaks[k + 1] ?? start,
      };
      const pieces: number = span.end > span.start ? GRID : 1;
      for (let step: number = 0; step < pieces; ++step) {
        const t: number =
          span.start + ((span.end - span.start) * step) / pieces;
        const values: number[] = valuesAt(t);
        try {
          whole.read(
            undefined,
            undefined,
            slots.map((slot: number): number | undefined =>
              slot < 0 ? undefined : values[slot],
            ),
            order,
          );
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          return {
            success: false,
            axis: "tracks",
            value: t,
            feasible: null,
            reason: `the rig refuses the pose at ${t} s: ${error.message}`,
            fix: "keep each joint within its limit, unlock an interlocked joint before moving it, and drive a coupled joint through its leader",
          };
        }
      }
    }
    return {
      success: true,
      plan: {
        entity: props.entity,
        start: Math.min(
          ...plans.map((p: IAutoMovieMotionProfile.IPlan): number => p.start),
        ),
        end: Math.max(
          ...plans.map((p: IAutoMovieMotionProfile.IPlan): number => p.end),
        ),
        pose: (t: number): IAutoMovieMotionPose<Link> => ({
          root: {
            position: { ...props.placement.position },
            rotation: { ...props.placement.rotation },
          },
          links: {},
          travels: travelsAt(t),
        }),
        rate: (): null => null,
        cycles,
        instants: instants.sort(
          (
            a: IAutoMovieMotionEntityPlan.IInstant,
            b: IAutoMovieMotionEntityPlan.IInstant,
          ): number => a.time - b.time,
        ),
      },
    };
  }

  /**
   * Bake a released ball on its playing surface and what it does to loose
   * targets: a bowling ball on the lane and its pins, a cue ball and its object
   * balls, a putt on the green.
   *
   * Use it after the performer's release, with the ball's displayed pose and
   * velocity, and show the props from the returned cache with its film second
   * offset. For a flight that meets nothing, use the performance's launch.
   *
   * The bodies are one rigid simulation at 120 Hz, so contact order and target
   * motion follow the profiles and materials given. Skill and seed change
   * nothing.
   *
   * @param input The release, the fixed surface, the placed targets and the
   *   simulated extent.
   * @returns The replay of every body and the first target the ball strikes, if
   *   any.
   * @throws {RangeError} For a duration that is not whole 120 Hz intervals
   *   inside its step budget, a negative release and a body of more than one
   *   segment: correct the duration, the release or the profile.
   */
  export function bake(
    input: IAutoMovieMotionHumanPrecisionDeck,
  ): Promise<IAutoMovieMotionHumanPrecisionDeck.IResult> {
    return bakeDeck(input);
  }

  /**
   * Read the pins a baked delivery leaves down: the bowling score of one ball.
   *
   * A pin is down when its axis leans past the angle at which its centre of
   * mass passes over the rim of its base at the cache's end; one moved but
   * standing is not (USBC). Use {@link pocketed} for balls dropped. Skill and
   * seed change nothing.
   *
   * @param props The placed pins, each upright on its base with +Y along its
   *   axis, and the baked deck.
   * @returns The ids of the pins down, in rack order.
   * @throws {RangeError} For a pin with no hull base below its centre of mass or
   *   one the cache lacks: give the pin its hull and bake it with the deck.
   */
  export function toppled(
    props: IAutoMovieMotionHumanBowling.IReadPinfall,
  ): string[] {
    return readToppled(props);
  }

  /**
   * Read the balls a baked shot drops into a pocket or a cup.
   *
   * A ball is credited at the first cache frame where the whole of it is below
   * the bed, to the mouth whose reach holds it then; one that falls elsewhere
   * left the table and is not credited. Use {@link toppled} for pins. Skill and
   * seed change nothing.
   *
   * @param props The balls, each one rigid sphere about its centre of mass, the
   *   mouths at bed height and the baked shot.
   * @returns The pocketed balls in the order they drop; empty when none does.
   * @throws {RangeError} For a ball with no sphere, no mouth, or a ball the cache
   *   lacks: give the sphere, a mouth, or bake the ball with the deck.
   */
  export function pocketed(
    props: IAutoMovieMotionHumanBilliards.IReadPocketed,
  ): IAutoMovieMotionHumanPrecisionDeck.IPocketed[] {
    return readPocketed(props);
  }

  /**
   * Read the direct goals one ball scores in a placed film.
   *
   * The fixed goal's `mouth` aperture is level, its origin on the sill and its
   * +Z toward the field. A drag-free spherical flight scores when it comes from
   * the field and the whole sphere passes inside the mouth before the flight
   * ends, is caught or is thrown again. Skill and seed change nothing.
   *
   * @param props The film, the ball and the fixed goal.
   * @returns The goals in flight order, each at the second the ball clears the
   *   plane.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `goal` for a movable
   *   goal or a mouth without positive dimensions or a level frame: fix the goal
   *   with its mouth facing the field.
   */
  export function goals(
    props: IAutoMovieMotionHumanWaterPolo.IGoal,
  ): readonly IAutoMovieMotionHumanWaterPolo.ICue[] {
    return readGoals(props);
  }

  /**
   * Seat a blade in a carrier and derive the line it is drawn and returned
   * along: a sword in its scabbard, a knife in its sheath.
   *
   * Use it to stage the two props, then draw and return the blade along the
   * carrier's own slider. The carrier may be worn or placed, upright or canted.
   * Use {@link hang} for where a worn carrier hangs.
   *
   * The seat is the mouth turned so the blade's +Y runs in; the entry lies out
   * along the mouth's +Y by the blade's reach and `clearance`. Skill and seed
   * change nothing.
   *
   * @param carrier The carrier, declaring the mouth.
   * @param blade The free blade, declaring its tip on its own +Y and its handle.
   * @param params The affordance ids and the drawn clearance, metres.
   * @returns The carrier with the seat, entry, slider and guide, the blade
   *   mounted on the seat, and the staged ids.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `mouth`, `tip` or
   *   `handle` a prop lacks, or a tip off the blade's +Y: name one it has.
   *   `parameter` on `clearance` that is not positive, and on `blade` for one
   *   already worn, mounted, moving or fixed: give a free blade.
   */
  export function sheathe(
    carrier: IAutoMovieMotionHumanProp,
    blade: IAutoMovieMotionHumanProp,
    params: IAutoMovieMotionHumanSheath.IParams,
  ): IAutoMovieMotionHumanSheath.IStaging {
    return sheatheProp(carrier, blade, params);
  }

  /**
   * Where a carrier hangs at its wearer's hip, read from that wearer's own
   * body, so one authored hang fits a narrow and a broad pelvis alike.
   *
   * The mouth stands on the belt line, out to the side turned ahead, beyond the
   * pelvis's colliders by the room. Use the result as the prop's `worn` frame.
   * Skill and seed change nothing. No refusal.
   *
   * @param body The wearer.
   * @param hang The hip, the belt line, the direction, the room, the carrier's
   *   mouth and its turn.
   * @returns The carrier's frame in the hips' posed frame.
   */
  export function hang(
    body: Pick<IAutoMovieMotionHumanBody, "profile">,
    hang: IAutoMovieMotionHumanSheath.IHang,
  ): IAutoMovieRigidTransform {
    return hangProp(body, hang);
  }
}

/** The captured shard frame and its scope on the film clock. */
interface IFractureCapture extends AutoMovieMotionProp.IFracturePlacement {
  readonly instant: Readonly<IAutoMovieMotionEntityPlan.IInstant>;
  readonly scope: IAutoMovieMotionInterval;
}

/** The effective floor for pieces with a shared vertical path. */
interface IFractureSupport extends IFractureCapture {
  readonly floor: ReturnType<
    typeof AutoMovieEnginePhysicalProjectile.planeCollider
  >;
}

/** One piece's first contact second and held reference height. */
interface IFractureLanding {
  readonly shard: AutoMovieEngineConvexFracture.IShard;
  readonly time: number;
  readonly height: number;
}

/** Bind the captured geometry and the floor on the film clock. */
function prepareFractureSupport(
  props: AutoMovieMotionProp.IFractureFall,
):
  | IAutoMovieMotionPreparationSuccess<IFractureSupport>
  | IAutoMovieEngineRefusal<"span" | "source" | "floor"> {
  const capture: ReturnType<typeof prepareFractureCapture> =
    prepareFractureCapture(props);
  if (!capture.success) return capture;
  const { frame, shards }: IFractureCapture = capture.value;
  let bottom: number = Infinity;
  for (const shard of shards)
    bottom = Math.min(bottom, fractureBottom(shard, frame.rotation));
  const floor: ReturnType<typeof prepareFractureFloor> = prepareFractureFloor(
    props.floor - bottom,
    props.floor,
  );
  if (!floor.success) return floor;
  return { success: true, value: { ...capture.value, floor: floor.value } };
}

/** Read the staged pieces at their replacement and release cue. */
function prepareFractureCapture(
  { source, end }: Pick<AutoMovieMotionProp.IFractureFall, "source" | "end">,
):
  | IAutoMovieMotionPreparationSuccess<IFractureCapture>
  | IAutoMovieEngineRefusal<"span" | "source"> {
  const instant: Readonly<IAutoMovieMotionEntityPlan.IInstant> = source.instant;
  const { time }: Readonly<IAutoMovieMotionEntityPlan.IInstant> = instant;
  if (!(time < end))
    return {
      success: false,
      type: "span",
      axis: "end",
      value: end,
      feasible: null,
      fix: "End the fall after the fracture cue.",
    };
  const placed: AutoMovieMotionProp.IFracturePlacement | null = source.at(time);
  if (placed === null || placed.shards.length === 0)
    return {
      success: false,
      type: "source",
      axis: "source.instant",
      value: time,
      feasible: null,
      fix: "Provide a fracture with pieces placed at its cue.",
    };
  return {
    success: true,
    value: { ...placed, instant: { ...instant }, scope: { start: time, end } },
  };
}

/** Find the lowest vertex relative to the origin at the captured attitude. */
function fractureBottom(
  { mesh }: AutoMovieEngineConvexFracture.IShard,
  rotation: IAutoMovieRigidTransform["rotation"],
): number {
  const { positions }: AutoMovieEngineConvexFracture.IShard["mesh"] = mesh;
  let bottom: number = Infinity;
  for (let i: number = 0; i < positions.length; i += 3)
    bottom = Math.min(
      bottom,
      AutoMovieEngineQuaternion.rotateVectorY(rotation, {
        x: positions[i]!,
        y: positions[i + 1]!,
        z: positions[i + 2]!,
      }),
    );
  return bottom;
}

/** Lift the level plane to the height at which the reference point stops. */
function prepareFractureFloor(
  support: number,
  floor: number,
):
  | IAutoMovieMotionPreparationSuccess<IFractureSupport["floor"]>
  | IAutoMovieEngineRefusal<"floor"> {
  if (!(Math.abs(support) < Infinity))
    return {
      success: false,
      type: "floor",
      axis: "floor",
      value: floor,
      feasible: null,
      fix: "Use a representable floor height relative to the placed pieces.",
    };
  return {
    success: true,
    value: AutoMovieEnginePhysicalProjectile.planeCollider(
      "floor",
      { x: 0, y: support, z: 0 },
      { x: 0, y: 1, z: 0 },
    ),
  };
}

/** Prepare the rigid reference point at its authored release rate. */
function prepareFractureLeg(
  { frame, scope }: IFractureCapture,
  velocity: IAutoMovieVector3,
): ReturnType<typeof AutoMovieEngineMotionBallistic.prepareFlight> {
  return AutoMovieEngineMotionBallistic.prepareFlight({
    projectile: {
      origin: frame.position,
      velocity,
      gravity: AutoMovieEngineGravity.DOWN,
      attitude: { kind: "fixed", rotation: frame.rotation },
    },
    radius: 0,
    scope,
  });
}

/** Refuse a first contact before the end of the common vertical path. */
function checkFractureFloor(
  flight: AutoMovieEngineMotionBallistic.IFlightLeg,
  floor: IFractureSupport["floor"],
):
  | { success: true }
  | IAutoMovieEngineRefusal<
      "floor" | AutoMovieEnginePhysicalProjectile.PlaneContactRefusal
    > {
  const contact: ReturnType<
    typeof AutoMovieEnginePhysicalProjectile.firstPlaneContact
  > = AutoMovieEnginePhysicalProjectile.firstPlaneContact(flight, [floor], {
    window: flight.interval,
  });
  if (!contact.success) return contact;
  if (contact.value !== null)
    return {
      success: false,
      type: "floor",
      axis: "floor",
      value: flight.placement.offset + contact.value.time,
      feasible: null,
      fix: "Start clear of the floor and end the fall by its first contact.",
    };
  return { success: true };
}

/* One planned track and the profile it plans. */
interface IPlanned {
  start: number;
  plan: IAutoMovieMotionProfile.IPlan;
  profile: IAutoMovieMotionProfile;

  /* A pendulum's period, seconds. */
  period: number | undefined;
}

/* Poses read between consecutive track ends. */
const GRID: number = 32;

/*
 * The second a profile's value has settled for the rig's check: its end, or
 * for a closer that never settles the second `e^-64` of its way is left, and
 * for a pendulum one whole period, after which it repeats.
 */
function settled(entry: IPlanned): number {
  const { profile, plan }: IPlanned = entry;
  if (profile.type === "pendulum") return plan.start + entry.period!;
  if (profile.type === "damped")
    return plan.start + 64 / (2 * Math.PI * profile.frequency);
  return plan.end;
}

/*
 * The relative tolerance of a join between a link's tracks: the profiles land
 * on their end values to rounding, so a join is exact to a few ulps.
 */
const JOIN: number = 1e-9;

/*
 * The first second a profile reaches a value, inside the window where it moves
 * one way: its whole move, or a pendulum's first half swing.
 */
function launch(
  profile: IAutoMovieMotionProfile,
  plan: IAutoMovieMotionProfile.IPlan,
  period: number | undefined,
  value: number,
): number {
  const end: number =
    profile.type === "pendulum"
      ? plan.start + period! / 2
      : profile.type === "damped"
        ? // e^-64 of the way left: the closer has reached the value or never will.
          plan.start + 64 / (2 * Math.PI * profile.frequency)
        : plan.end;
  const first: number = plan.at(plan.start).value;
  const last: number = plan.at(end).value;
  // Measured along the direction the value moves, the profile never falls.
  const sign: number = last >= first ? 1 : -1;
  return prepareMonotoneInverse(
    (t: number): number => sign * plan.at(t).value,
    plan.start,
    end,
  )(sign * value);
}

/*
 * A moved link and its tracks in time order.
 */
interface IMoved<Link extends string> {
  link: Link;
  list: IPlanned[];
}
