import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieMotionTravelTrack } from "@automovie/interface";
import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
import { playgroundEntityLaw } from "./playgroundEntityLaw";
import type { AutoMovieKinematicsRigidCarrierSample } from "@automovie/kinematics";
import type {
  IAutoMovieMotionMovement,
  IAutoMovieMotionTrajectory,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieMotionRowing, AutoMovieMotionVehicle } from "@automovie/motions";

import type { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";
import { playgroundLeggedMove } from "./playgroundLeggedMove";
import { playgroundVehicleDrive } from "./playgroundVehicleDrive";
import type { playgroundWaterLaw } from "./playgroundWaterLaw";

/**
 * Adapt an authored vehicle or ridden-animal trajectory to the performance's native
 * moving prop and its articulation tracks. Root, grips and the take share one
 * sampled native ride. Prop tracks retain the final wheel and control
 * positions. A trajectory or a joint key at action instants the composition has not
 * placed yet has not begun or is not yet met: the vehicle holds at its start,
 * and its trajectory publishes no instants.
 *
 * @param object The vehicle and its placed trajectory.
 * @param model The same stationary archetype passed to the prop.
 * @param oceans The named surfaces available to a hull.
 * @returns The trajectory reader and its tracks, absent for a stationary scene
 *   prop.
 */
export function playgroundVehicleTrajectory(
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  oceans?: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
  leader?: playgroundVehicleTrajectory.ITrajectory,
  observe?: PlaygroundConstraintRefusal.ObserveSample,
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
  if (errors.length) return { success: false, value: null, errors };
  // Hold only the root while a departure cue is unresolved. A door still
  // follows the film clock while the driver boards the stationary vehicle.
  const prepared = object.tow !== undefined
    ? tow(object, model, leader, travels)
    : begins === undefined
      ? playgroundVehicleDrive.ride({
          type: "entity", model: playMovement.reference(object.subject),
          course: { type: "placement", placement: playgroundEntityLaw.placement(object) },
          travels,
        }, object.subject, [model.declaration])
      : drive(object, model, begins, oceans, travels);
  if (!prepared.success) return prepared;
  const ride = prepared.value;
  let previous: number | undefined;
  let sample: ArchetypeRegistry.ISample;
  function at(seconds: number): ArchetypeRegistry.ISample {
    if (seconds !== previous) {
      sample = ride.at(seconds);
      previous = seconds;
    }
    return sample;
  }
  const articulations = [...new Set([...Object.keys(at(0).state), ...travels.map((track) => track.link)])];
  let composed:
    | IPosedSample
    | undefined;
  function posed(
    seconds: number,
    given: Readonly<Record<string, number>>,
  ): SceneArchetype.Model {
    const frame = at(seconds);
    const shown = frame.archetype ?? model;
    const set = { ...frame.state, ...given };
    if (Object.keys(set).length === 0) return shown;
    const key: string = JSON.stringify(set);
    if (composed?.seconds !== seconds || composed.key !== key) {
      const posed = prepareGalleryModel.pose(shown, set);
      const point = at(seconds).placement.translation;
      if (observe !== undefined) {
        for (const warning of posed.warnings ?? [])
          observe(PlaygroundConstraintRefusal.sampled(warning, object.subject, seconds, point));
        if (!posed.success)
          for (const error of posed.errors)
            observe(PlaygroundConstraintRefusal.sampled(error, object.subject, seconds, point));
      }
      if (!posed.success) throw posed.errors[0];
      composed = { seconds, key, model: posed.value };
    }
    return composed.model;
  }
  const value: playgroundVehicleTrajectory.ITrajectory = {
    begins,
    linkParts: ride.linkParts,
    movement: ride.movement,
    models: ride.models,
    placement: (seconds: number): IAutoMovieRigidTransform => {
      const pose: IAutoMovieTransform = at(seconds).placement;
      return { position: pose.translation, rotation: pose.rotation };
    },
    contact: (id: string) =>
      (seconds: number, given: Readonly<Record<string, number>>): IAutoMovieTransform =>
        AutoMovieGeometryTransform.compose(at(seconds).placement, posed(seconds, given).affordance(id).frame),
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
    tracks: articulations.map(
      (articulation: string): IAutoMovieMotionHumanProp.ITrack => ({
        articulation,
        start: 0,
        travel: (seconds: number): number => at(seconds).state[articulation] ?? 0,
      }),
    ),
  };
  return { success: true, value, warnings: prepared.warnings };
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

    /** Each articulation's travel over the film. */
    tracks: IAutoMovieMotionHumanProp.ITrack[];
  }
}

function drive(
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  begins: number,
  oceans: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean> | undefined,
  travels: readonly IAutoMovieMotionTravelTrack[],
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  const { at: _start, water, row, ...route } = object.trajectory!;
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    ...route,
    time: begins,
    start: { x: object.x, z: object.z, heading: object.yaw },
  };
  if (travels.length && ["createDoubleScull", "createHorse", "createPony", "createDog", "createOx"].includes(object.producer))
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "joints", object.joints,
      "The gait or rowing law owns the rig's articulation.",
      "Remove the separate vehicle joint keys.",
    );
  if (object.producer !== "createDoubleScull") {
    if (water !== undefined || row !== undefined)
      return PlaygroundConstraintRefusal.unavailable(
        object.subject, "trajectory", object.trajectory,
        "This vehicle does not supply a scull for the rowing trajectory.",
        "Use a stock double scull or remove the stroke and ocean references.",
      );
    return buildRide(object.producer, model, trajectory, object.subject, travels);
  }
  const ocean = water === undefined ? undefined : oceans?.get(water)?.movement;
  if (row === undefined || (water !== undefined && ocean === undefined))
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "trajectory.row", object.trajectory,
      "The scull has no stroke or its named ocean is unavailable.",
      "Author a stroke and place the referenced ocean.",
    );
  return playgroundVehicleDrive.ride(
    AutoMovieMotionRowing.scull({
      model: playMovement.reference(object.subject),
      trajectory,
      surface: ocean,
      stroke: {
        stroke: row.stroke,
        catch: row.catch,
        finish: row.finish,
        slip: row.slip,
        rhythm: row.rhythm,
        clearance: row.bladeClearance,
        slide: { driveEnd: row.driveEnd, recoveryStart: row.recoveryStart },
      },
    }),
    object.subject,
    [model.declaration],
  );
}

function tow(
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  leader: playgroundVehicleTrajectory.ITrajectory | undefined,
  travels: readonly IAutoMovieMotionTravelTrack[],
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  if (object.trajectory !== undefined || object.producer !== "createCart" || leader?.movement === undefined)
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

/** Live trajectory builders paired with `ArchetypeRegistry.trajectoryExpression`. */
const RIDE_BUILDERS: Readonly<
  Record<
    string,
    (
      model: SceneArchetype.Model,
      trajectory: IAutoMovieMotionTrajectory.ITrajectory,
      subject: string,
      travels: readonly IAutoMovieMotionTravelTrack[],
    ) => IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null>
  >
> = {
  createChariot: playgroundVehicleDrive,
  createCar: playgroundVehicleDrive,
  createBicycle: playgroundVehicleDrive,
  createMotorcycle: playgroundVehicleDrive,
  createHorse: (model, trajectory, subject) =>
    playgroundLeggedMove(
      model,
      trajectory,
      subject,
    ),
  createPony: (model, trajectory, subject) =>
    playgroundLeggedMove(
      model,
      trajectory,
      subject,
    ),
  createDog: (model, trajectory, subject) =>
    playgroundLeggedMove(model, trajectory, subject),
  createOx: (model, trajectory, subject) =>
    playgroundLeggedMove(model, trajectory, subject),
  createTransitBus: rigidRide,
  createCart: rigidRide,
  createCarriage: rigidRide,
};

/** Carry the unchanged model and its passenger contacts along the planned route. */
function rigidRide(
  model: SceneArchetype.Model,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  subject: string,
  travels: readonly IAutoMovieMotionTravelTrack[],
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
  );
}

/** Resolve and run the live trajectory builder for a producer. */
function buildRide(
  id: string,
  model: SceneArchetype.Model,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  subject: string,
  travels: readonly IAutoMovieMotionTravelTrack[],
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  if (!Object.hasOwn(RIDE_BUILDERS, id))
    return PlaygroundConstraintRefusal.unavailable(
      subject, "trajectory.producer", id,
      `"${id}" does not supply a vehicle trajectory.`,
      "Use a stock model with a trajectory driver.",
    );
  return RIDE_BUILDERS[id]!(model, trajectory, subject, travels);
}

interface IPosedSample {
  seconds: number;
  key: string;
  model: SceneArchetype.Model;
}
