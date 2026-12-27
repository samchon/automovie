import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IAskedPlace } from "./IAskedPlace";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Half a turn about `+X`, after which the second of two surfaces is read. */
const FACING: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

/**
 * Tell which frame a wish puts at a place of another one, or `null` where it asks for no place.
 *
 * Two surfaces count from the plane of the flat one, whichever side names it. The slip of a round
 * one is a sum over the time, and the height over uneven ground no height over a plane, so neither
 * tells where the frame has to be.
 */
export function placeOfAsk(ask: StatementAsk): IAskedPlace | null {
  if (ask.type === "place")
    return { a: ask.in, b: ask.frame, parts: ["x", "y", "z"], extent: null, turned: ask.at.rotation };
  if (ask.type !== "hold") return null;
  const { a, b, surfaces } = ask;
  if (surfaces === null)
    return { a, b, parts: ["x", "y", "z"], extent: null, turned: STILL };
  const { height, rolls } = surfaces;
  const extent: number | null = height === null ? null : extentOf(height.over);
  const stands: readonly ("x" | "y" | "z")[] = height !== null && height.touch === null
    ? ["y"]
    : [];
  if (height?.plane === "b")
    return stands.length === 0 ? null : { a: b, b: a, parts: stands, extent, turned: null };
  const parts: readonly ("x" | "y" | "z")[] = rolls === null
    ? ["x", ...stands, "z"]
    : stands;
  return parts.length === 0 ? null : { a, b, parts, extent, turned: FACING };
}

/** The greatest distance of a surface from the origin of its frame, metres. */
function extentOf({ points, radius, disc }: ISurfacePoints): number {
  return points.reduce(
    (most: number, { x, y, z }): number => Math.max(most, Math.sqrt(x * x + y * y + z * z)),
    0,
  ) + radius + (disc?.radius ?? 0);
}
