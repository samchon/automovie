import type { AutoMovieEngineRigidCarrierSample } from "@automovie/engine";
import * as archetypes from "@automovie/archetypes";
import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";

import type { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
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
 * @throws {Error} If a fixed, worn, or unsupported prop names a vehicle trajectory.
 */
export function playgroundVehicleTrajectory(
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  oceans?: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
  leader?: playgroundVehicleTrajectory.ITrajectory,
): playgroundVehicleTrajectory.ITrajectory | undefined {
  if (object.trajectory === undefined && object.tow === undefined) {
    if (object.joints !== undefined)
      throw new Error(
        "Native joint keys need a vehicle trajectory on " + object.subject + ".",
      );
    return undefined;
  }
  if (
    object.worn !== undefined ||
    object.mounted !== undefined ||
    object.fixed === true ||
    object.rotation !== undefined ||
    (object.y ?? 0) !== 0
  )
    throw new Error(
      `The vehicle trajectory of "${object.subject}" must start at a level moving prop's floor placement.`,
    );
  // A trajectory waiting on an action instant not yet placed has not begun: the
  // vehicle holds at its start (`IPlaygroundComposition.Seconds`), every
  // second read as the trajectory's first.
  const begins: number | undefined = object.tow === undefined
    ? placed(object.trajectory!.at ?? 0)
    : leader?.begins;
  const ride: ArchetypeRegistry.IRide = object.tow === undefined
    ? drive(object, model, begins ?? 0, oceans)
    : tow(object, model, leader?.plan);

  // Every reader of one film second shares one native ride sample.
  let previous: number | undefined;
  let sample: ArchetypeRegistry.ISample;
  function at(seconds: number): ArchetypeRegistry.ISample {
    const read: number = begins === undefined ? 0 : seconds;
    if (read !== previous) {
      sample = ride.at(read);
      previous = read;
    }
    return sample;
  }
  // A key at an action instant not yet placed is not yet met.
  const keyed: [string, readonly IPlacedKey[]][] = Object.entries(
    object.joints ?? {},
  ).map(
    ([id, keys]: [string, readonly IPlaygroundComposition.IJointKey[]]): [
      string,
      IPlacedKey[],
    ] => [
      id,
      keys.flatMap((key: IPlaygroundComposition.IJointKey): IPlacedKey[] => {
        const seconds: number | undefined = placed(key.seconds);
        return seconds === undefined ? [] : [{ seconds, value: key.value }];
      }),
    ],
  );
  for (const [id, keys] of keyed) {
    model.travel(id);
    if (
      keys[0]?.seconds !== 0 ||
      keys.some(
        (key: IPlacedKey, index: number): boolean =>
          index > 0 && key.seconds <= keys[index - 1]!.seconds,
      )
    )
      throw new Error(
        `Joint "${id}" on "${object.subject}" needs increasing keys from film second zero.`,
      );
  }
  const articulations: string[] = [
    ...new Set([
      ...Object.keys(at(0).state),
      ...keyed.map(([id]: [string, readonly IPlacedKey[]]): string => id),
    ]),
  ];
  function state(seconds: number): Partial<Record<string, number>> {
    return {
      ...at(seconds).state,
      ...Object.fromEntries(
        keyed.map(
          ([id, keys]: [string, readonly IPlacedKey[]]): [string, number] => [
            id,
            jointValue(keys, seconds),
          ],
        ),
      ),
    };
  }
  // The ride's sample with the performance's articulation state composed on
  // it: a travel the state names is set on the model, any other keeps the
  // ride's own or its joint key's. One second's composition is shared by
  // every contact read at it.
  let composed:
    | { seconds: number; key: string; model: SceneArchetype.Model }
    | undefined;
  function posed(
    seconds: number,
    given: Readonly<Record<string, number>>,
  ): SceneArchetype.Model {
    // An archetype ride carries its own moved model, posed beyond its
    // articulations; a vehicle law's ride moves the model at rest.
    const shown: SceneArchetype.Model =
      (at(seconds).archetype as SceneArchetype.Model | undefined) ?? model;
    const set: Partial<Record<string, number>> = {
      ...state(seconds),
      ...given,
    };
    if (
      shown !== model &&
      keyed.length === 0 &&
      Object.keys(given).every(
        (articulation: string): boolean =>
          shown.state[articulation] === given[articulation],
      )
    )
      return shown;
    const key: string = JSON.stringify(set);
    if (composed?.seconds !== seconds || composed.key !== key)
      composed = { seconds, key, model: shown.articulate(set) };
    return composed.model;
  }
  return {
    begins,
    plan: ride.plan,
    placement: (seconds: number): IAutoMovieRigidTransform => {
      const pose: IAutoMovieTransform = at(seconds).placement;
      return { position: pose.translation, rotation: pose.rotation };
    },
    contact: (id: string) =>
      (seconds: number, given: Readonly<Record<string, number>>): IAutoMovieTransform =>
        archetypes.AutoMovieArchetypeFrame.compose(
          at(seconds).placement,
          posed(seconds, given).affordance(id).frame,
        ),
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
        travel: (seconds: number): number => state(seconds)[articulation] ?? 0,
      }),
    ),
  };
}
export namespace playgroundVehicleTrajectory {
  /** A vehicle trajectory's readers on the film clock. */
  export interface ITrajectory {
    /** The start cue, with undefined while the entire ride waits on it. */
    begins: number | undefined;

    /** The route if another entity needs the same moving sites. */
    plan: IAutoMovieMotionEntityPlan | undefined;

    /** The vehicle's world frame at a film second. */
    placement: (seconds: number) => IAutoMovieRigidTransform;

    /**
     * A named affordance's world frame at a film second, on the ride's model
     * with the performance's articulation state composed on it
     * (`IAutoMovieMotionHumanProp.point`): a travel the state names is set, any
     * other keeps the ride's own or its joint key's.
     */
    contact: AutoMovieEngineRigidCarrierSample.Point;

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
): ArchetypeRegistry.IRide {
  const { at: _start, water, row, ...route } = object.trajectory!;
  const trajectory: archetypes.AutoMovieArchetypeTrajectory.ITrajectory = {
    ...route,
    time: begins,
    start: { x: object.x, z: object.z, heading: object.yaw },
  };
  if (object.producer !== "createDoubleScull") {
    if (water !== undefined || row !== undefined)
      throw new Error(`${object.subject} does not supply a scull for this trajectory`);
    return buildRide(object.producer, model, trajectory, object.subject);
  }
  const ocean = water === undefined ? undefined : oceans?.get(water)?.surface;
  if (row === undefined || (water !== undefined && ocean === undefined))
    throw new Error(`${object.subject} needs a stroke and each named ocean must be placed`);
  const scull = model as Parameters<typeof archetypes.AutoMovieArchetypeDoubleScull.vehicle>[0];
  return playgroundVehicleDrive(
    scull,
    archetypes.AutoMovieArchetypeDoubleScull.vehicle(scull, row),
    trajectory,
    object.subject,
    ocean === undefined ? undefined : (time): IAutoMovieMotionGround => ({
      height: (x, z): number => ocean.at(x, z, time).height,
    }),
  );
}

function tow(
  object: IPlaygroundComposition.IObject,
  model: SceneArchetype.Model,
  leader: IAutoMovieMotionEntityPlan | undefined,
): ArchetypeRegistry.IRide {
  if (object.trajectory !== undefined || object.producer !== "createCart" || leader === undefined)
    throw new Error(`${object.subject} needs a stock cart and one moving tow leader`);
  const cart = model as Parameters<typeof archetypes.AutoMovieArchetypeCart.towed>[0];
  return playgroundVehicleDrive.ride(PlaygroundConstraintRefusal.read(
    AutoMovieMotionVehicle.tow({
      entity: AutoMovieEngineEntity.fromModel(cart),
      vehicle: archetypes.AutoMovieArchetypeCart.towed(cart),
      leader: AutoMovieEngineEntity.prepareReader(leader),
      site: object.tow!.site,
      start: leader.start,
      end: leader.end,
    }),
    object.subject,
  ));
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

/** Interpolate adjacent named values and hold the final one after its key. */
function jointValue(keys: readonly IPlacedKey[], seconds: number): number {
  const later: number = keys.findIndex(
    (key: IPlacedKey): boolean => key.seconds > seconds,
  );
  if (later < 1) return (later === -1 ? keys.at(-1) : keys[0])!.value;
  const a: IPlacedKey = keys[later - 1]!;
  const b: IPlacedKey = keys[later]!;
  return (
    a.value +
    ((seconds - a.seconds) / (b.seconds - a.seconds)) * (b.value - a.value)
  );
}

/** Live trajectory builders paired with `ArchetypeRegistry.trajectoryExpression`. */
const RIDE_BUILDERS: Readonly<
  Record<
    string,
    (
      model: object,
      trajectory: archetypes.AutoMovieArchetypeTrajectory.ITrajectory,
      subject: string,
    ) => ArchetypeRegistry.IRide
  >
> = {
  createCar: (model, trajectory, subject) => {
    const car = model as Parameters<
      typeof archetypes.AutoMovieArchetypeCar.vehicle
    >[0];
    return playgroundVehicleDrive(
      car,
      archetypes.AutoMovieArchetypeCar.vehicle(car),
      trajectory,
      subject,
    );
  },
  createBicycle: (model, trajectory, subject) => {
    const bicycle = model as Parameters<
      typeof archetypes.AutoMovieArchetypeBicycle.vehicle
    >[0];
    return playgroundVehicleDrive(
      bicycle,
      archetypes.AutoMovieArchetypeBicycle.vehicle(bicycle),
      trajectory,
      subject,
    );
  },
  createMotorcycle: (model, trajectory, subject) => {
    const machine = model as Parameters<
      typeof archetypes.AutoMovieArchetypeMotorcycle.vehicle
    >[0];
    return playgroundVehicleDrive(
      machine,
      archetypes.AutoMovieArchetypeMotorcycle.vehicle(machine),
      trajectory,
      subject,
    );
  },
  createHorse: (model, trajectory, subject) =>
    playgroundLeggedMove(
      model as archetypes.AutoMovieArchetype<string, string>,
      trajectory,
      subject,
    ),
  createPony: (model, trajectory, subject) =>
    playgroundLeggedMove(
      model as archetypes.AutoMovieArchetype<string, string>,
      trajectory,
      subject,
    ),
  createDog: (model, trajectory, subject) =>
    playgroundLeggedMove(model as archetypes.AutoMovieArchetype<string, string>, trajectory, subject),
  createOx: (model, trajectory, subject) =>
    playgroundLeggedMove(model as archetypes.AutoMovieArchetype<string, string>, trajectory, subject),
  createCart: (model, trajectory) =>
    archetypeRide(
      archetypes.AutoMovieArchetypeRide.along(
        model as Parameters<typeof archetypes.AutoMovieArchetypeRide.along>[0],
        trajectory,
      ),
    ),
  createCarriage: (model, trajectory) =>
    archetypeRide(
      archetypes.AutoMovieArchetypeRide.along(
        model as Parameters<typeof archetypes.AutoMovieArchetypeRide.along>[0],
        trajectory,
      ),
    ),
};

/** Resolve and run the live trajectory builder for a producer. */
function buildRide(
  id: string,
  model: object,
  trajectory: archetypes.AutoMovieArchetypeTrajectory.ITrajectory,
  subject: string,
): ArchetypeRegistry.IRide {
  if (!Object.hasOwn(RIDE_BUILDERS, id))
    throw new Error(`"${id}" does not supply a vehicle trajectory.`);
  return RIDE_BUILDERS[id]!(model, trajectory, subject);
}

/** An archetype ride as the shared ride reader. */
function archetypeRide(
  ride: archetypes.AutoMovieArchetypeRide.IRide<string, string>,
): ArchetypeRegistry.IRide {
  return {
    at: (seconds: number): ArchetypeRegistry.ISample => {
      const sample: archetypes.AutoMovieArchetypeRide.ISample<string, string> =
        ride.at(seconds);
      return {
        placement: sample.placement,
        state: sample.archetype.state,
        archetype: sample.archetype,
      };
    },
    instants: ride.instants.map(({ label, time }) => ({
      label,
      seconds: time,
    })),
  };
}
