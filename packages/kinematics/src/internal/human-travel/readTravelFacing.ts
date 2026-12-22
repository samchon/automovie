import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieMotionHumanWalkFacingYaw, IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitKnot } from "../human-gait/IGaitKnot";
import { readKnot } from "../human-gait/readKnot";
import type { ITravelRequest } from "./ITravelRequest";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Where the chest faces on a route. */
interface ITravelFacing {
  /** The heading, in degrees, of a body at a place and a second of the route. */
  at: (station: IAutoMovieVector3, second: number) => number;

  /** Whether it changes with time while the body stands. */
  moves: boolean;
}

/**
 * Read where the chest faces, for a route that states it.
 *
 * @returns `"path"` along the way, and `undefined` where a named frame has no
 *   place.
 */
export function readTravelFacing(
  { part: { props: { facing } }, stance: { entry: { root } }, opening = 0, resolved }: ITravelRequest,
): ITravelFacing | "path" | undefined {
  function toward(station: IAutoMovieVector3, point: IAutoMovieVector3, turn: number): number {
    const way: IAutoMovieVector3 = V.horizontal(V.subtract(point, station));
    // A body that stands on the point has no direction to it.
    return V.length(way) === 0 ? root.heading : V.heading(way) + turn;
  }
  if (facing === undefined || facing === "path") return "path";
  if (facing === "entry") return { at: (): number => root.heading, moves: false };
  if (facing.type === "toward")
    return { at: (station: IAutoMovieVector3): number => toward(station, facing.toward, facing.turn ?? 0), moves: false };
  if (facing.type === "yaw") {
    let heading: number = facing.yaw;
    const read: (second: number) => IGaitKnot = readKnot([{ second: -opening, position: ORIGIN, heading },
      ...(facing.keys ?? []).map(({ time, yaw }: IAutoMovieMotionHumanWalkFacingYaw.IKey): IGaitKnot => {
        heading += Math3.shortestDegrees(yaw - heading);
        return { second: time - opening, position: ORIGIN, heading };
      })]);
    return { at: (_: IAutoMovieVector3, second: number): number => read(second).heading, moves: !!facing.keys?.length };
  }
  if (!resolved?.facing) return undefined;
  const read: (second: number) => IGaitKnot = readKnot(resolved.facing);
  return { at: (station: IAutoMovieVector3, second: number): number => toward(station, read(second).position, 0),
    moves: resolved.facing.length > 1 };
}
