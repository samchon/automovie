import type { IAutoMovieEnvironmentItem } from "@automovie/interface";
import { AutoMovieEngineMotionClip } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieClip,
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieModel,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMoviePropSpec,
  IAutoMovieSurface,
  IAutoMovieTrackedRide,
  IAutoMovieTransform,
} from "@automovie/interface";

import { composeContactFramesRigidContactFrames } from "../articulated-placement/composeContactFramesRigidContactFrames";
import { TRACKED_RIDE_LEVEL_TOLERANCE } from "./TRACKED_RIDE_LEVEL_TOLERANCE";
import { createTrackedRails } from "./createTrackedRails";
import { createTrackedRidePlatform } from "./createTrackedRidePlatform";
import { placeTrackedRideDistance } from "./placeTrackedRideDistance";
import { prepareTrackedRideKeys } from "./prepareTrackedRideKeys";
import { prepareTrackedRideRailDistance } from "./prepareTrackedRideRailDistance";

/**
 * Place a path, its moving car and its usable waiting platforms as one
 * module.
 *
 * The route's geometric clock runs in metres. The film clock linearly advances
 * through the author's distance marks, inserting a clip key wherever a rail
 * station or distance mark is reached. Both the ordinary object motion reader
 * and the rider's carrier reader can sample the returned clip with
 * `prepareBakedTransformFromClipsAt`. Between the keys, the motion uses linear
 * translation and quaternion interpolation, the same approximation in both
 * views; its centre lies on the sampled path and its border rails interpolate
 * corresponding cross sections. Named stops are static anchors. The exported
 * carrier-affordance anchors describe the initial pose.
 *
 * @param input Path, rigid car with a named threshold and rider contact, time
 *   marks, and named held stops.
 * @returns An environment module with models, set pieces, prop, support and
 *   object clip.
 * @throws {Error} On malformed timing, gauge, carrier, threshold or stop
 *   positions, or if a threshold is not level and side-aligned in its placed
 *   stop frame.
 */
export function createTrackedRide(
  input: IAutoMovieTrackedRide,
): IAutoMovieEnvironmentItem["use"] {
  const path: IAutoMovieTrackedRide["path"] = input.path;
  const gauge: number = input.gauge ?? 1.2;
  if (gauge <= 0.1)
    throw new Error("Tracked ride gauge must be wider than the 0.1 m rail");

  const schedule: IAutoMovieTrackedRide.IMark[] = input.schedule.map(
    (mark: IAutoMovieTrackedRide.IMark): IAutoMovieTrackedRide.IMark => ({
      ...mark,
    }),
  );
  if (schedule.length < 2 || schedule[0]!.time !== 0)
    throw new Error(
      "Tracked ride expects at least two time marks, starting at zero",
    );
  schedule.forEach((mark: IAutoMovieTrackedRide.IMark, index: number): void => {
    if (index > 0 && mark.time <= schedule[index - 1]!.time)
      throw new Error(
        `Tracked ride schedule[${index}] time must increase finitely`,
      );
    if (mark.distance < 0 || mark.distance > path.length)
      throw new Error(
        `Tracked ride schedule[${index}] distance falls outside the path`,
      );
  });

  const stopDistances: Set<number> = new Set<number>();
  for (let i: number = 1; i < schedule.length; ++i)
    if (schedule[i]!.distance === schedule[i - 1]!.distance)
      stopDistances.add(placeTrackedRideDistance(path, schedule[i]!.distance));
  const stops: [string, number][] = Object.entries(input.stops);
  if (stops.length === 0)
    throw new Error("Tracked ride needs a named boarding stop");
  for (const [name, distance] of stops) {
    if (name.trim().length === 0 || name.includes("/"))
      throw new Error(
        `Tracked ride stop "${name}" must be one nonblank path segment`,
      );
    if (!stopDistances.has(placeTrackedRideDistance(path, distance)))
      throw new Error(
        `Tracked ride stop "${name}" needs a scheduled dwell at ${distance} m`,
      );
  }

  const car: IAutoMovieModel = structuredClone(input.car);
  if (car.origin !== "generated" || car.skeleton !== null)
    throw new Error("Tracked ride car must be a generated rigid model");
  const boarding: IAutoMovieAffordance | undefined = car.affordances?.find(
    (contact: IAutoMovieAffordance): boolean => contact.id === input.boarding,
  );
  if (
    boarding?.kind !== "surface" ||
    boarding.width === undefined ||
    boarding.width <= 0 ||
    Math.abs(boarding.frame.translation.x) <= TRACKED_RIDE_LEVEL_TOLERANCE
  )
    throw new Error(
      `Tracked ride boarding "${input.boarding}" must be a dimensioned surface on a car side`,
    );
  const boardingWidth: number = boarding.width;
  if (
    !(car.affordances ?? []).some(
      (contact: IAutoMovieAffordance): boolean =>
        contact.kind === "seat" ||
        contact.kind === "handle" ||
        contact.kind === "bar",
    )
  )
    throw new Error("Tracked ride car needs a named seat, handle or bar");

  const samples: IAutoMovieTrackedRide.IMark[] = prepareTrackedRideKeys(
    path.stations,
    schedule,
  );
  const times: number[] = samples.map((key) => key.time);
  const rail: (t: number) => number = prepareTrackedRideRailDistance(samples);
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = times.map(
    (time, index) => ({ name: `railKey${index + 1}`, time }),
  );
  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentModule.IResult => {
    const scopedCar: IAutoMovieModel = {
      ...structuredClone(car),
      id: `${context.id}/carrier`,
    };
    const prop: IAutoMoviePropSpec = {
      node: scopedCar.id,
      model: scopedCar,
      articulation: null,
    };

    /**
     * Compose the same local path with the occurrence's assigned world frame.
     */
    function at(distance: number): IAutoMovieTransform {
      return composeContactFramesRigidContactFrames(
        context.frame,
        path.frame(distance),
      );
    }

    const first: IAutoMovieTransform = at(samples[0]!.distance);
    const rails: IAutoMovieModel = createTrackedRails(
      `${context.id}/track`,
      path,
      gauge,
    );
    const clip: IAutoMovieClip = AutoMovieEngineMotionClip.entityPlanToClip({
      id: `${scopedCar.id}/travel`,
      name: "Tracked ride travel",
      node: scopedCar.id,
      sampleRate: null,
      plan: {
        start: times[0]!,
        end: times[times.length - 1]!,
        instants,
        pose: (t: number): IAutoMovieMotionPose => {
          const { translation, rotation }: IAutoMovieTransform = at(rail(t));
          return {
            root: { position: translation, rotation },
            links: {},
            travels: {},
          };
        },
      },
    });
    const anchors: Record<string, IAutoMovieTransform> = Object.fromEntries(
      (scopedCar.affordances ?? []).map(
        (contact: IAutoMovieAffordance): [string, IAutoMovieTransform] => [
          `carrier/${contact.id}`,
          composeContactFramesRigidContactFrames(first, contact.frame),
        ],
      ),
    );
    const platforms: Map<number, IAutoMovieSurface> = new Map<
      number,
      IAutoMovieSurface
    >();
    for (const [name, distance] of stops) {
      const position: number = placeTrackedRideDistance(path, distance);
      const root: IAutoMovieTransform = at(position);
      const threshold: IAutoMovieTransform =
        composeContactFramesRigidContactFrames(root, boarding.frame);
      anchors[`stops/${name}`] = threshold;
      if (!platforms.has(position))
        platforms.set(
          position,
          createTrackedRidePlatform(
            `${context.id}/stops/${name}`,
            root,
            threshold,
            boarding,
            boardingWidth,
          ),
        );
    }
    const surfaces: IAutoMovieSurface[] = [...platforms.values()];
    const value: IAutoMovieEnvironmentContribution = {
      anchors,
      models: [rails, scopedCar],
      set: [
        {
          node: rails.id,
          model: rails.id,
          position: context.frame.translation,
          rotation: context.frame.rotation,
        },
        {
          node: scopedCar.id,
          model: scopedCar.id,
          position: first.translation,
          rotation: first.rotation,
        },
      ],
      props: [prop],
      spaces: [
        {
          id: `${context.id}/platforms`,
          surfaces,
          walkable: surfaces.map(
            (surface: IAutoMovieSurface): string => surface.id,
          ),
        },
      ],
      objectMotions: [clip],
    };
    return { success: true, value };
  };
}
