import {
  AutoMovieCoreMath,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreTransform,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieResult,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";

/** Usable waiting width beside the car, metres. */
const WIDTH: number = 1.5;

/** Least platform length along the track, metres. */
const LENGTH: number = 3;

/** The components of +Y off vertical that the engine's unit rotations allow. */
const LEVEL: number = 1e-6;

/**
 * A level waiting platform alongside a stopped car's boarding threshold.
 *
 * @param id The surface's id.
 * @param car The stopped car's world frame.
 * @param boarding The car's boarding surface.
 * @param side The side of the car it is on: 1 for +X, -1 for -X.
 * @returns The platform at the threshold's height, or a refusal of a tilted
 *   stop.
 */
export function createTrackedRidePlatform(
  id: string,
  car: IAutoMovieTransform,
  boarding: IAutoMovieAffordance,
  side: number,
): IAutoMovieResult<IAutoMovieSurface, IAutoMovieArchetypeError, null> {
  const threshold: IAutoMovieTransform = AutoMovieCoreTransform.compose(
    car,
    boarding.frame,
  );
  const up: IAutoMovieVector3 = AutoMovieCoreTransform.axis(threshold, "y");
  if (up.y <= 0 || Math.abs(up.x) > LEVEL || Math.abs(up.z) > LEVEL)
    return refuseArchetypeOperation({
      kind: "site",
      archetype: id,
      axis: "boarding",
      value: threshold,
      reason: `Tracked ride stop "${id}" boarding surface must be level and upward`,
      fix: "Stop on level rail.",
      location: { point: threshold.translation },
    });
  const { x, y, z } = boarding.frame.translation;
  const near: number = x + (side * (boarding.width ?? 0)) / 2;
  const half: number = Math.max(LENGTH, boarding.depth ?? 0) / 2;
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.preparePoint({
      position: car.translation,
      rotation: car.rotation,
    });
  return {
    success: true,
    value: {
      id,
      kind: "platform",
      polygon: [
        { x: near, y, z: z - half },
        { x: near + side * WIDTH, y, z: z - half },
        { x: near + side * WIDTH, y, z: z + half },
        { x: near, y, z: z + half },
      ].map((corner) => ({
        ...place(corner),
        y: 0,
      })),
      height: { kind: "constant", value: threshold.translation.y },
      color: AutoMovieCoreMath.srgbHexToLinearColor("#b9b4a9"),
    },
  };
}
