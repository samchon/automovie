import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentModule,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieSurface,
  IAutoMovieTrackedRide,
  IAutoMovieTransform,
} from "@automovie/interface";

import { composeContactFramesRigidContactFrames } from "../articulated-placement/composeContactFramesRigidContactFrames";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import type { ITrackedRidePlacedStop } from "./ITrackedRidePlacedStop";
import { TRACKED_RIDE_LEVEL_TOLERANCE } from "./TRACKED_RIDE_LEVEL_TOLERANCE";
import { createTrackedRails } from "./createTrackedRails";
import { createTrackedRidePlatform } from "./createTrackedRidePlatform";
import { placeTrackedRideDistance } from "./placeTrackedRideDistance";

/**
 * Place a path, its car and its waiting platforms as one module.
 *
 * The car stands at its rest distance. The carrier anchors are its contacts
 * there, and each stop's anchor is the boarding threshold of a car held at the
 * stop.
 *
 * @param input Path, rigid car with a named threshold and rider contact, rest
 *   distance and named stops.
 * @returns A module that places the rails, the car and the platforms, or
 *   reports the distance, car or boarding input that cannot be placed.
 */
export function createTrackedRide(
  input: IAutoMovieTrackedRide,
): IAutoMovieEnvironmentItem["use"] {
  const findings: IAutoMovieError[] = [];
  const path: IAutoMovieTrackedRide["path"] = input.path;
  const stops: [string, number][] = Object.entries(input.stops);
  for (const [axis, distance] of [
    ["rest", input.rest],
    ...stops.map(([name, at]): [string, number] => [`stops.${name}`, at]),
  ] satisfies [string, number][])
    if (distance < 0 || distance > path.length)
      reject(axis, distance, `Tracked ride ${axis} falls outside the path`,
        `Give a distance from zero to ${path.length} m.`);

  const boarding: IAutoMovieAffordance | undefined = input.car.affordances?.find(
    (contact: IAutoMovieAffordance): boolean => contact.id === input.boarding,
  );
  if (
    boarding?.kind !== "surface" ||
    boarding.width === undefined ||
    Math.abs(boarding.frame.translation.x) <= TRACKED_RIDE_LEVEL_TOLERANCE
  )
    reject("boarding", input.boarding,
      `Tracked ride boarding "${input.boarding}" must be a dimensioned surface on a car side`,
      "Name a boarding surface on the side of the car with a width.");
  if (findings.length !== 0 || boarding?.width === undefined)
    return (): IAutoMovieEnvironmentModule.IResult => ({
      success: false, value: null, errors: findings,
    });
  const boardingWidth: number = boarding.width;

  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentModule.IResult => {
    const car: IAutoMovieModel = { ...input.car, id: `${context.id}/carrier` };
    const rails: IAutoMovieModel = createTrackedRails(
      `${context.id}/track`,
      path,
      input.gauge ?? 1.2,
    );
    const rest: IAutoMovieTransform = at(input.rest);
    const anchors: Record<string, IAutoMovieTransform> = Object.fromEntries(
      (car.affordances ?? []).map(
        (contact: IAutoMovieAffordance): [string, IAutoMovieTransform] => [
          `carrier/${contact.id}`,
          composeContactFramesRigidContactFrames(rest, contact.frame),
        ],
      ),
    );
    const platforms: Map<number, ITrackedRidePlacedStop> = new Map();
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    for (const [name, distance] of stops) {
      const position: number = placeTrackedRideDistance(path, distance);
      const existing: ITrackedRidePlacedStop | undefined = platforms.get(
        position,
      );
      if (existing !== undefined) {
        anchors[`stops/${name}`] = existing.threshold;
        continue;
      }
      const root: IAutoMovieTransform = at(position);
      const threshold: IAutoMovieTransform =
        composeContactFramesRigidContactFrames(root, boarding.frame);
      const platform: ReturnType<typeof createTrackedRidePlatform> = createTrackedRidePlatform(
        `${context.id}/stops/${name}`,
        root,
        threshold,
        boarding,
        boardingWidth,
      );
      warnings.push(...(platform.warnings ?? []));
      if (!platform.success) {
        errors.push(...platform.errors);
        continue;
      }
      platforms.set(position, { surface: platform.value, threshold });
      anchors[`stops/${name}`] = threshold;
    }
    const surfaces: IAutoMovieSurface[] = [...platforms.values()].map(
      ({ surface }: ITrackedRidePlacedStop): IAutoMovieSurface => surface,
    );
    const value: IAutoMovieEnvironmentContribution = {
      anchors,
      models: [rails, car],
      set: [
        {
          node: rails.id,
          model: rails.id,
          position: context.frame.translation,
          rotation: context.frame.rotation,
        },
        {
          node: car.id,
          model: car.id,
          position: rest.translation,
          rotation: rest.rotation,
        },
      ],
      props: [{ node: car.id, model: car, articulation: null }],
      ...(surfaces.length === 0 ? {} : { spaces: [
        {
          id: `${context.id}/platforms`,
          surfaces,
          walkable: surfaces.map(({ id }: IAutoMovieSurface): string => id),
        },
      ] }),
    };
    return errors.length === 0
      ? { success: true, value, warnings }
      : { success: false, value, errors, warnings };

    /** The frame on the placed path at a distance. */
    function at(distance: number): IAutoMovieTransform {
      return composeContactFramesRigidContactFrames(
        context.frame,
        path.frame(distance),
      );
    }
  };

  function reject(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
  ): void {
    findings.push(...refuseArchetypeOperation({
      kind: "parameter", archetype: "trackedRide", axis, value, reason, fix,
    }).errors);
  }
}
