import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieMotionTravelTrack } from "@automovie/interface";
import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
import { playgroundEntityPlan } from "./playgroundEntityPlan";
import type { AutoMovieKinematicsRigidCarrierSample } from "@automovie/kinematics";
import type {
  IAutoMovieMotionMovement,
  IAutoMovieMotionTrajectory,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieMotionRowing, AutoMovieMotionVehicle } from "@automovie/motions";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";
import { playgroundLeggedMove } from "./playgroundLeggedMove";
import { playgroundVehicleDrive } from "./playgroundVehicleDrive";
import type { playgroundWaterLaw } from "./playgroundWaterLaw";

/**
 * Adapt an authored vehicle or ridden-animal trajectory to the performance's native
 * moving performer. Root, grips and the take share one
 * sampled native ride. Movement profiles retain the final wheel and control
 * positions. A trajectory or a joint key at action instants the composition has not
 * placed yet has not begun or is not yet met: the vehicle holds at its start,
 * and its trajectory publishes no instants. An input the vehicle has no use for
 * and a joint whose keys have no order are left out of the ride, with a finding
 * for each.
 *
 * @param object The vehicle and its placed trajectory.
 * @param model The same stationary archetype passed to the prop.
 * @param oceans The named surfaces available to a hull.
 * @returns The trajectory reader and movement, absent for a stationary scene
 *   prop and for a vehicle that cannot follow its route.
 */
export function playgroundVehicleTrajectory(
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  oceans?: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
  leader?: playgroundVehicleTrajectory.ITrajectory,
  observe?: PlaygroundConstraintRefusal.ObserveSample,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<playgroundVehicleTrajectory.ITrajectory | null, IAutoMovieError> {
  if (object.trajectory === undefined && object.tow === undefined) {
    if (object.joints !== undefined)
      return PlaygroundConstraintRefusal.unavailable(
        object.subject, "joints", object.joints,
        "Native joint keys need a vehicle trajectory.",
        "Provide a trajectory or remove the joint keys.",
      );
    return { success: true, value: null };
  }
  if (
    object.worn !== undefined ||
    object.mounted !== undefined ||
    object.fixed === true ||
    object.rotation !== undefined ||
    (object.y ?? 0) !== 0
  )
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "trajectory", object.trajectory,
      "The trajectory needs a free vehicle at its level floor placement.",
      "Set a floor origin and remove initial fixed, mounted or worn placement.",
    );
  const begins: number | undefined = object.tow === undefined
    ? placed(object.trajectory!.at ?? 0)
    : leader?.begins;
  const travels: IAutoMovieMotionTravelTrack[] = [];
  const errors: IAutoMovieError[] = [];
  for (const [id, source] of Object.entries(object.joints ?? {})) {
    const keys: IPlacedKey[] = [];
    for (const key of source) {
      const seconds = placed(key.seconds);
      if (seconds === undefined) break;
      keys.push({ seconds, value: key.value });
    }
    if (source.length !== 0 && keys.length === 0) continue;
    if (
      keys[0]?.seconds !== 0 ||
      keys.some(
        (key: IPlacedKey, index: number): boolean =>
          index > 0 && key.seconds <= keys[index - 1]!.seconds,
      )
    )
      errors.push(PlaygroundConstraintRefusal.finding(
        object.subject, `joints.${id}`, source,
        "The joint keys do not increase from film second zero.",
        "Start the joint at second zero and give every later key a unique increasing time.",
        "temporal",
      ));
    else if (keys.length === 1 && keys[0]!.value !== 0)
      errors.push(PlaygroundConstraintRefusal.finding(
        object.subject, `joints.${id}`, source,
        "A non-rest opening value needs a closing key.",
        "Place the end of the hold on the film clock.", "temporal",
      ));
    else for (let i = 1; i < keys.length; ++i) {
      const a = keys[i - 1]!;
      const b = keys[i]!;
      travels.push({
        type: "track", link: id,
        profile: { type: "linear", start: a.seconds, end: b.seconds, from: a.value, to: b.value },
      });
    }
  }
  const prepared = object.tow !== undefined
    ? tow(object, model, leader, travels, compiler)
    : drive(object, model, begins, oceans, travels, errors, compiler);
  if (!prepared.success) return { ...prepared, errors: [...errors, ...prepared.errors] };
  const ride = prepared.value;
  function posed(
    seconds: number,
    given: Readonly<Record<string, number>>,
    frame: ArchetypeRegistry.ISample = ride.at(seconds),
  ): SceneArchetype.Model {
    const shown = frame.archetype ?? model;
    const set = { ...frame.state, ...given };
    if (Object.keys(set).length === 0) return shown;
    const result = prepareGalleryModel.pose(shown, set);
    if (observe !== undefined) {
      const point = frame.placement.translation;
      for (const warning of result.warnings ?? [])
        observe(PlaygroundConstraintRefusal.sampled(warning, object.subject, seconds, point));
      if (!result.success)
        for (const error of result.errors)
          observe(PlaygroundConstraintRefusal.sampled(error, object.subject, seconds, point));
    }
    // A caller who hears no finding must not take the fallback for the pose.
    if (!result.success && observe === undefined) throw result.errors[0];
    return result.value;
  }
  const value: playgroundVehicleTrajectory.ITrajectory = {
    begins,
    linkParts: ride.linkParts,
    movement: ride.movement,
    models: ride.models,
    placement: (seconds: number): IAutoMovieRigidTransform => {
      const pose: IAutoMovieTransform = ride.at(seconds).placement;
      return { position: pose.translation, rotation: pose.rotation };
    },
    contact: (id: string) =>
      (seconds: number, given: Readonly<Record<string, number>>): IAutoMovieTransform => {
        const frame = ride.at(seconds);
        return AutoMovieGeometryTransform.compose(frame.placement, posed(seconds, given, frame).affordance(id).frame);
      },
    model: posed,
    gaits: (begins === undefined ? [] : ride.instants)
      .filter((instant: ArchetypeRegistry.IInstant): boolean =>
        instant.label.startsWith("gait:"),
      )
      .map(
        (instant: ArchetypeRegistry.IInstant): IPlaygroundComposition.ICue => ({
          name: instant.label,
          seconds: instant.seconds,
        }),
      ),
    // The trajectory's own instants, once it has begun.
    instants:
      begins === undefined
        ? []
        : ride.instants
            .filter(
              (instant: ArchetypeRegistry.IInstant): boolean =>
                !instant.label.startsWith("gait:"),
            )
            .map(
              (
                instant: ArchetypeRegistry.IInstant,
              ): IPlaygroundComposition.ICue => ({
                name: instant.label,
                seconds: instant.seconds,
              }),
            ),
  };
  return errors.length === 0
    ? { success: true, value, warnings: prepared.warnings }
    : { success: false, value, errors, warnings: prepared.warnings };
}
export namespace playgroundVehicleTrajectory {
  /** A vehicle trajectory's readers on the film clock. */
  export interface ITrajectory {
    /** Model-local parts driven by the ride even when its scalar state is constant. */
    linkParts: ArchetypeRegistry.IRide["linkParts"];

    /** The start cue, with undefined while the entire ride waits on it. */
    begins: number | undefined;

    /** The declared movement another entity can follow. */
    movement: IAutoMovieMotionMovement | undefined;
    models: ArchetypeRegistry.IRide["models"];

    /** The vehicle's world frame at a film second. */
    placement: (seconds: number) => IAutoMovieRigidTransform;

    /**
     * A named affordance's world frame at a film second, on the ride's model
     * with the performance's articulation state composed on it
     * (`IAutoMovieMotionHumanProp.point`): a travel the state names is set, any
     * other keeps the ride's own or its joint key's.
     */
    contact: AutoMovieKinematicsRigidCarrierSample.Point;

    /** The model posed with the same articulation state, in its own frame. */
    model: (
      seconds: number,
      state: Readonly<Record<string, number>>,
    ) => SceneArchetype.Model;

    /**
     * The ride's own gait changes, each named by its `gait:<from>-<to>` label
     * at its film second; none for a vehicle.
     */
    gaits: IPlaygroundComposition.ICue[];

    /**
     * The ride's named instants other than its gait changes at their film
     * seconds: the trajectory's `depart`, `stop` and the rest its plan names, and
     * any its support adds, such as a crank's top dead centres; none while it
     * waits on an action instant not yet placed.
     */
    instants: IPlaygroundComposition.ICue[];

  }
}

/** Plan the ride, adding to `errors` what it leaves out. */
function drive(
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  begins: number | undefined,
  oceans: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean> | undefined,
  keyed: readonly IAutoMovieMotionTravelTrack[],
  errors: IAutoMovieError[],
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  const { at: _start, water, row, ...route } = object.trajectory!;
  const capability = ArchetypeRegistry.trajectoryCapability(model);
  if (capability === null)
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "trajectory.producer", object.producer,
      `"${object.producer}" does not supply a vehicle trajectory.`,
      "Use a stock model with a trajectory driver.",
    );
  const articulated: boolean = capability === "legged" || capability === "rowing";
  if (keyed.length && articulated)
    errors.push(PlaygroundConstraintRefusal.finding(
      object.subject, "joints", object.joints,
      "The gait or rowing law owns the rig's articulation.",
      "Remove the separate vehicle joint keys.",
    ));
  const travels: readonly IAutoMovieMotionTravelTrack[] = articulated ? [] : keyed;
  if (capability !== "rowing" && (water !== undefined || row !== undefined))
    errors.push(PlaygroundConstraintRefusal.finding(
      object.subject, "trajectory", object.trajectory,
      "This vehicle does not supply a scull for the rowing trajectory.",
      "Use a stock double scull or remove the stroke and ocean references.",
    ));
  const ocean = water === undefined ? undefined : oceans?.get(water)?.movement;
  if (capability === "rowing" && row === undefined)
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "trajectory.row", object.trajectory,
      "The scull has no stroke.",
      "Author a stroke.",
    );
  if (capability === "rowing" && water !== undefined && ocean === undefined)
    errors.push(PlaygroundConstraintRefusal.finding(
      object.subject, "trajectory.water", water,
      "The ocean the scull names is unavailable, so it rows on still water.",
      "Place the referenced ocean.",
    ));
  if (capability === "legged" && object.gait === undefined)
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "gait", object.gait,
      "The animal has no gait clock.", "Supply the gait for this route.",
    );
  // A pending cue holds a valid carrier at its placement. Its doors still follow the film clock.
  if (begins === undefined)
    return playgroundVehicleDrive.ride({
      type: "entity", model: playMovement.reference(object.subject),
      course: { type: "placement", placement: playgroundEntityPlan.placement(object) },
      travels,
    }, object.subject, [model.declaration], compiler);
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    ...route,
    time: begins,
    start: { x: object.x, z: object.z, heading: object.yaw },
  };
  if (capability === "legged")
    return playgroundLeggedMove(model, trajectory, object.subject, object.gait!, compiler);
  if (capability === "vehicle")
    return playgroundVehicleDrive(model, trajectory, object.subject, travels, compiler);
  if (capability === "rigid")
    return rigidRide(model, trajectory, object.subject, travels, compiler);
  const stroke = row!;
  return playgroundVehicleDrive.ride(
    AutoMovieMotionRowing.scull({
      model: playMovement.reference(object.subject),
      trajectory,
      surface: ocean,
      stroke: {
        stroke: stroke.stroke,
        catch: stroke.catch,
        finish: stroke.finish,
        slip: stroke.slip,
        rhythm: stroke.rhythm,
        clearance: stroke.bladeClearance,
        slide: { driveEnd: stroke.driveEnd, recoveryStart: stroke.recoveryStart },
      },
    }),
    object.subject,
    [model.declaration],
    compiler,
  );
}

function tow(
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  leader: playgroundVehicleTrajectory.ITrajectory | undefined,
  travels: readonly IAutoMovieMotionTravelTrack[],
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  if (object.trajectory !== undefined || model.runningGear?.type !== "towed" || leader?.movement === undefined)
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "tow", object.tow,
      "The tow has no usable stock cart and moving leader.",
      "Place a stock cart without its own trajectory and name a moving leader.",
    );
  return playgroundVehicleDrive.ride(
    AutoMovieMotionVehicle.tow({
      model: playMovement.reference(object.subject),
      leader: leader.movement,
      travels,
      site: object.tow!.site,
    }),
    object.subject,
    [...leader.models, model.declaration],
    compiler,
  );
}

/*
 * A joint key at its placed film second.
 */
interface IPlacedKey {
  /*
   * Film seconds.
   */
  seconds: number;

  /*
   * The articulation's travel.
   */
  value: number;
}

/*
 * A film second as placed: the second itself, or none for action instants the
 * composition has not placed yet (`PlaygroundPerformance` places them).
 */
function placed(at: IPlaygroundComposition.Seconds): number | undefined {
  return typeof at === "number" ? at : undefined;
}

/** Carry the unchanged model and its passenger contacts along the planned route. */
function rigidRide(
  model: SceneArchetype.Model,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  subject: string,
  travels: readonly IAutoMovieMotionTravelTrack[],
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  return playgroundVehicleDrive.ride(
    {
      type: "entity",
      model: playMovement.reference(subject),
      travels,
      course: { type: "trajectory", trajectory, bank: 0 },
    },
    subject,
    [model.declaration],
    compiler,
  );
}
