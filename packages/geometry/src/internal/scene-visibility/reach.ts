import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConnectorLanding,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISightCone } from "./ISightCone";
import { coversSight } from "./coversSight";
import { narrowSightCone } from "./narrowSightCone";
import { openingSight } from "./openingSight";

/**
 * Every space that sight from the camera enters, with the spaces around them.
 *
 * Sight starts with the picture's own directions and is cut down at each
 * opening it passes (Luebke and Georges, "Portals and Mirrors: Simple, Fast
 * Evaluation of Potentially Visible Sets", 1995), here as cones of directions
 * instead of boxes on the screen. A place may be entered through several
 * openings. It is walked again only for directions it was not walked for, which
 * also ends every circle.
 *
 * @param starts Spaces that the whole picture is assumed to see into.
 * @param view Directions of the picture, or null for every direction.
 */
export function reach(props: {
  environment: IAutoMovieBuiltEnvironment;
  camera: IAutoMovieVector3;
  starts: readonly string[];
  view: ISightCone | null;
}): Set<string> {
  const { environment, camera } = props;
  const exits: Map<Place, { to: Place; sight: ISightCone | null }[]> =
    new Map();
  function join(places: readonly Place[], sight: ISightCone | null): void {
    for (const from of places)
      for (const to of places)
        if (from !== to) {
          const bucket = exits.get(from);
          if (bucket === undefined) exits.set(from, [{ to, sight }]);
          else bucket.push({ to, sight });
        }
  }
  const boundaries: Map<string, IAutoMovieBuiltBoundary> = new Map(
    environment.boundaries.map((boundary) => [boundary.id, boundary]),
  );
  for (const opening of environment.openings) {
    const boundary = boundaries.get(opening.boundary);
    if (boundary === undefined) continue;
    // A boundary of one space is its envelope, so its openings lead outside.
    join(
      boundary.spaces.length === 1
        ? [boundary.spaces[0]!, null]
        : boundary.spaces,
      openingSight(boundary, opening, camera),
    );
  }
  // A connector joins every pair of its stops, and sight runs both ways even
  // when walking is declared one way. The hole it takes through a floor is not
  // declared, so it bounds no direction.
  for (const connector of environment.connectors)
    join(
      [
        connector.from,
        ...(connector.landings ?? []).map(
          (landing: IAutoMovieConnectorLanding): string => landing.space,
        ),
        connector.to,
      ],
      null,
    );

  const walked: Map<Place, (ISightCone | null)[]> = new Map();
  const queue: { place: Place; sight: ISightCone | null }[] = [];
  function enter(place: Place, sight: ISightCone | null): void {
    if (sight !== null && sight.rays.length === 0) return;
    const before = walked.get(place) ?? [];
    if (before.some((outer) => coversSight(outer, sight))) return;
    walked.set(place, [...before, sight]);
    queue.push({ place, sight });
  }
  for (const start of props.starts) enter(start, props.view);
  for (let head: number = 0; head < queue.length; ++head) {
    const { place, sight } = queue[head]!;
    for (const exit of exits.get(place) ?? [])
      enter(exit.to, narrowSightCone(sight, exit.sight));
  }

  // A space around a visible one is visible, but sight never passes through it:
  // two closed rooms do not see each other for sharing a floor.
  const parents: Map<string, string | null> = new Map(
    environment.spaces.map((space) => [space.id, space.parent]),
  );
  const visible: Set<string> = new Set();
  for (const place of walked.keys())
    for (
      let id: string | null = place;
      id !== null && !visible.has(id);
      id = parents.get(id) ?? null
    )
      visible.add(id);
  return visible;
}

/** A space that sight enters, or null for the exterior. */
type Place = string | null;
