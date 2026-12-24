import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * The frames of both sides that a relation or a goal brings together, or nothing when it has no
 * two sides.
 */
export function sidesOf(
  staging: IAutoMovieResolvedStaging,
  { statement, frames, sets }: IAutoMovieResolvedStatement,
): readonly (readonly IAutoMovieResolvedFrame[])[] {
  if (statement.type !== "relation" && statement.type !== "goal") return [];
  return frames.length > 1
    ? frames.slice(0, 2).map((frame) => [frame])
    : sets.slice(0, 2).map((set) => framesOfSet(staging, set));
}

/** One frame for each link whose solids a group names. */
function framesOfSet(
  { bodies }: IAutoMovieResolvedStaging,
  { parts }: IAutoMovieResolvedSet,
): readonly IAutoMovieResolvedFrame[] {
  return parts.flatMap((
    { body, links, solids },
  ): readonly IAutoMovieResolvedFrame[] => {
    // The numbers of single solids name no link, so all links of their body count.
    const named: readonly number[] = solids.length > 0 ? [...bodies[body]!.rig.links.keys()] : [...links];
    return named.map((link) => ({
      type: "fixed",
      body,
      link,
      site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }));
  });
}
