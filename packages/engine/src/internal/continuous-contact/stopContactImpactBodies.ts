import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

/**
 * Apply one search's stops to the bodies.
 *
 * Each body keeps its place; a body that states no change is kept itself.
 */
export function stopContactImpactBodies(
  bodies: readonly IAutoMovieResolveContactEvents.IBody[],
  stops: IAutoMovieResolveContactEvents.IStops,
): readonly IAutoMovieResolveContactEvents.IBody[] {
  return bodies.map((body): IAutoMovieResolveContactEvents.IBody => {
    const stopped = body.stopped?.(stops);
    if (stopped === undefined) return body;
    return {
      id: body.id,
      distance: stopped.distance.bind(stopped),
      axis: "axis" in stopped
        ? stopped.axis?.bind(stopped)
        : body.axis?.bind(body),
      speed: "speed" in stopped
        ? stopped.speed?.bind(stopped)
        : body.speed?.bind(body),
      departure: "departure" in stopped
        ? stopped.departure?.bind(stopped)
        : body.departure?.bind(body),
      carried: "carried" in stopped
        ? stopped.carried?.bind(stopped)
        : body.carried?.bind(body),
    };
  });
}
