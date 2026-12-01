import type {
  IAutoMovieSolidAtlas,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTraceTrialTrial,
} from "@automovie/interface";

import { AutoMovieEngineSolidDomain } from "../../AutoMovieEngineSolidDomain";
import { AutoMovieSolidTraceObservation } from "../AutoMovieSolidTraceObservation";
import type { AutoMovieEngineSolidTraceSolve } from "../../AutoMovieEngineSolidTraceSolve";

/*
 * Read a feasible Newton host trial, using declared atlas adjacency at a closed
 * chart boundary.
 *
 * The atlas maps an exterior proposal to the nearest shared boundary's foot in
 * its neighbour. That is only a numerical initialization: the meeting solver
 * must evaluate its actual residual there and accept descent before changing
 * faces. No exterior source value or imagined continuation is read. An optional
 * internal observation records only the guard already executed; it cannot
 * change a trial, crossing budget or query sequence.
 */
export function solidTraceTrial(
  host: IAutoMovieSolidAtlas,
  face: number,
  u: number,
  v: number,
  canCross: boolean,
  observation?: AutoMovieEngineSolidTraceSolve.IObservation,
): IAutoMovieSolidTraceTrialTrial | null {
  if (observation !== undefined) observation.trial = null;
  const current: IAutoMovieSolidSurface | undefined = host.faces[face];
  if (current === undefined)
    return AutoMovieSolidTraceObservation.reject(observation, "invalid-host-chart", [u, v], face);
  if (AutoMovieEngineSolidDomain.contains(current, u)) {
    const jet: IAutoMovieSolidSurface.IJet | null =
      AutoMovieEngineSolidDomain.jet(current, u, v);
    return jet === null
      ? AutoMovieSolidTraceObservation.reject(observation, "host-jet-unavailable", [u, v], face)
      : { face, u, v, crossed: false, jet };
  }
  if (!canCross)
    return AutoMovieSolidTraceObservation.reject(
      observation,
      "host-crossing-budget",
      [u, v],
      face,
    );
  const next: ReturnType<IAutoMovieSolidAtlas["across"]> = host.across(
    face,
    u,
    v,
  );
  if (next === null)
    return AutoMovieSolidTraceObservation.reject(observation, "host-open-boundary", [u, v], face);
  const surface: IAutoMovieSolidSurface | undefined = host.faces[next.face];
  if (surface === undefined)
    return AutoMovieSolidTraceObservation.reject(
      observation,
      "host-receiver-unavailable",
      [next.u, next.v],
      next.face,
    );
  const jet: IAutoMovieSolidSurface.IJet | null =
    AutoMovieEngineSolidDomain.jet(surface, next.u, next.v);
  return jet === null
    ? AutoMovieSolidTraceObservation.reject(
        observation,
        "host-jet-unavailable",
        [next.u, next.v],
        next.face,
      )
    : { ...next, crossed: true, jet };
}
