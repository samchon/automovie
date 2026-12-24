import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedEvent,
} from "@automovie/interface";

import type { FrameTurner } from "./FrameTurner";

/**
 * Tell where each relation begins and ends: the origin of its first frame, and the
 * outward normal there when it joins two surfaces.
 *
 * A begin is read from the right and an end from the left, because the relation holds
 * on that side. A frame without a place there leaves both out.
 *
 * @param numbers Number of each statement among the written relations.
 * @param leading The first frame of each relation that begins or ends, by its number.
 */
export function placeEvents(
  staging: IAutoMovieResolvedStaging,
  numbers: Int32Array,
  events: readonly IAutoMovieStagedEvent[],
  leading: ReadonlyMap<number, FrameTurner>,
): readonly IAutoMovieStagedEvent[] {
  const surfaces: ReadonlySet<number> = new Set(
    staging.statements.flatMap(({ statement }, number) =>
      statement.type === "relation" && statement.meet === "surfaces"
        ? [numbers[number]!]
        : [],
    ),
  );
  return events.map((event) => {
    if (event.relation < 0 || (event.kind !== "begin" && event.kind !== "end"))
      return event;
    const placed = leading.get(event.relation)!(
      event.second,
      event.kind === "begin" ? "right" : "left",
    );
    if (!placed) return event;
    const { position, rotation } = placed.at;
    return {
      ...event,
      point: position,
      normal: surfaces.has(event.relation)
        ? AutoMovieGeometryQuaternion.rotateVector(rotation, {
            x: 0,
            y: 1,
            z: 0,
          })
        : null,
    };
  });
}
