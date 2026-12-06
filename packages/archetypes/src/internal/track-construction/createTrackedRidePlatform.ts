import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { TRACKED_RIDE_LEVEL_TOLERANCE } from "./TRACKED_RIDE_LEVEL_TOLERANCE";
import { TRACKED_RIDE_PLATFORM_WIDTH } from "./TRACKED_RIDE_PLATFORM_WIDTH";

/**
 * Place a visible walkable platform directly alongside its level threshold.
 *
 * @param id The platform surface's id.
 * @param root The car's placed frame at the stop.
 * @param threshold The boarding surface's placed frame at the stop.
 * @param boarding The car's boarding surface.
 * @param width The boarding surface's positive width, metres.
 * @returns A platform from the threshold's outer edge outward, as deep as the
 *   threshold and at least 3 m, at the threshold's height.
 * @throws {Error} When the threshold is not level, upward and aligned with the
 *   car's side.
 */
export function createTrackedRidePlatform(
  id: string,
  root: IAutoMovieTransform,
  threshold: IAutoMovieTransform,
  boarding: IAutoMovieAffordance,
  width: number,
): IAutoMovieSurface {
  const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    threshold.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    threshold.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const carSide: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    root.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const alignment: number = AutoMovieEngineVector3.dot(lateral, carSide);
  if (
    AutoMovieEngineVector3.cross(lateral, forward).y >= 0 ||
    Math.abs(lateral.y) > TRACKED_RIDE_LEVEL_TOLERANCE ||
    Math.abs(forward.y) > TRACKED_RIDE_LEVEL_TOLERANCE ||
    Math.abs(alignment) < 1 - TRACKED_RIDE_LEVEL_TOLERANCE
  )
    throw new Error(
      `Tracked ride stop "${id}" boarding surface must be level, upward and side-aligned`,
    );

  const side: number = Math.sign(alignment * boarding.frame.translation.x);
  const near: number = (side * width) / 2;
  const far: number = near + side * TRACKED_RIDE_PLATFORM_WIDTH;
  const halfDepth: number = Math.max(1.5, (boarding.depth ?? 0) / 2);
  const corners: readonly (readonly [number, number])[] = [
    [near, -halfDepth],
    [far, -halfDepth],
    [far, halfDepth],
    [near, halfDepth],
  ];
  const polygon: IAutoMovieVector3[] = corners.map(
    ([x, z]: readonly [number, number]): IAutoMovieVector3 => {
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        threshold.translation,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(lateral, x),
          AutoMovieEngineVector3.scale(forward, z),
        ),
      );
      return { ...point, y: 0 };
    },
  );
  return {
    id,
    kind: "platform",
    polygon,
    height: { kind: "constant", value: threshold.translation.y },
    color: AutoMovieEngineMath.srgbHexToLinearColor("#b9b4a9"),
  };
}
