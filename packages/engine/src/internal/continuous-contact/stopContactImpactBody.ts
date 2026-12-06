import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

/**
 * Prepare one body as the given stops leave it.
 *
 * A body that states no change (`stopped` absent) is kept itself; a reader
 * the change leaves out is the body's own, except its composed frame `at`,
 * which only the change itself can give.
 */
export function stopContactImpactBody(
  body: IAutoMovieResolveContactEvents.IBody,
  stops: IAutoMovieResolveContactEvents.IStops,
): IAutoMovieResolveContactEvents.IBody {
  const stopped = body.stopped?.(stops);
  if (stopped === undefined) return body;
  return {
    id: body.id,
    distance: stopped.distance.bind(stopped),
    axis: "axis" in stopped ? stopped.axis?.bind(stopped) : body.axis?.bind(body),
    speed: "speed" in stopped ? stopped.speed?.bind(stopped) : body.speed?.bind(body),
    // A frame replaces `distance` and `axis` at its second, so only the
    // change's own frame matches the change's own surface; the base body's
    // frame would read the unstopped pose.
    at: stopped.at?.bind(stopped),
    bounds:
      "bounds" in stopped
        ? stopped.bounds?.bind(stopped)
        : body.bounds?.bind(body),
    departure:
      "departure" in stopped
        ? stopped.departure?.bind(stopped)
        : body.departure?.bind(body),
    carried:
      "carried" in stopped
        ? stopped.carried?.bind(stopped)
        : body.carried?.bind(body),
  };
}
