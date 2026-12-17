import { AutoMovieCoreTransform } from "@automovie/core";
import type {
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentModule,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieSurface,
  IAutoMovieTrackedRide,
  IAutoMovieTransform,
} from "@automovie/interface";

import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import { createTrackedRails } from "./createTrackedRails";
import { createTrackedRidePlatform } from "./createTrackedRidePlatform";

/**
 * A track, its car at rest and its waiting platforms as one module.
 *
 * The carrier anchors are the car's contacts at rest. Each stop's anchor is the
 * boarding threshold of a car held at the stop, and stops at one distance share
 * a platform.
 */
export function createTrackedRide(
  input: IAutoMovieTrackedRide,
): IAutoMovieEnvironmentItem["use"] {
  const track = createTrackedRails(input);
  if (!track.success) return (): IAutoMovieEnvironmentModule.IResult => track;
  const boarding = input.car.affordances?.find(
    (contact) => contact.id === input.boarding,
  );
  const side: number = Math.sign(boarding?.frame.translation.x ?? 0);
  if (boarding?.kind !== "surface" || boarding.width === undefined || side === 0) {
    const refused = refuseArchetypeOperation({
      kind: "parameter",
      archetype: "trackedRide",
      axis: "boarding",
      value: input.boarding,
      reason: `Tracked ride boarding "${input.boarding}" must be a dimensioned surface on a car side`,
      fix: "Name a boarding surface on the side of the car with a width.",
    });
    return (): IAutoMovieEnvironmentModule.IResult => refused;
  }
  const stops: [string, number][] = Object.entries(input.stops);
  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentModule.IResult => {
    const rails: IAutoMovieModel = { ...track.value, id: `${context.id}/track` };
    const car: IAutoMovieModel = { ...input.car, id: `${context.id}/carrier` };
    const rest: IAutoMovieTransform = track.value.placed("rest", context.frame);
    const anchors: Record<string, IAutoMovieTransform> = {};
    for (const { id, frame } of car.affordances ?? [])
      anchors[`carrier/${id}`] = AutoMovieCoreTransform.compose(rest, frame);
    const surfaces: IAutoMovieSurface[] = [];
    const errors: IAutoMovieError[] = [];
    for (const [name, distance] of stops) {
      const stopped: IAutoMovieTransform = track.value.placed(
        `stops/${name}`,
        context.frame,
      );
      const platform = createTrackedRidePlatform(
        `${context.id}/stops/${name}`,
        stopped,
        boarding,
        side,
      );
      if (!platform.success) {
        errors.push(...platform.errors);
        continue;
      }
      anchors[`stops/${name}`] = AutoMovieCoreTransform.compose(
        stopped,
        boarding.frame,
      );
      if (stops.find(([, at]) => at === distance)?.[0] === name)
        surfaces.push(platform.value);
    }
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
      ...(surfaces.length === 0
        ? {}
        : {
            spaces: [
              {
                id: `${context.id}/platforms`,
                surfaces,
                walkable: surfaces.map(({ id }) => id),
              },
            ],
          }),
    };
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  };
}
