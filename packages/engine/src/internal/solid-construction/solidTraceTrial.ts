import type {
  IAutoMovieSolidAtlas,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTraceTrialTrial,
} from "@automovie/interface";

import { AutoMovieEngineSolidDomain } from "../../geometry/AutoMovieEngineSolidDomain";
import type { AutoMovieEngineSolidTraceSolve } from "../../geometry/AutoMovieEngineSolidTraceSolve";
import { rejectSolidTraceTrial } from "../solid-trace/rejectSolidTraceTrial";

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
    return rejectSolidTraceTrial(observation, "invalid-host-chart", [u, v], face);
  if (AutoMovieEngineSolidDomain.contains(current, u)) {
    const sample = AutoMovieEngineSolidDomain.jet(current, u, v);
    return sample.value === null
      ? rejectSolidTraceTrial(
          observation, "host-jet-unavailable", [u, v], face,
          sample.success ? undefined : sample.errors,
        )
      : { face, u, v, crossed: false, jet: sample.value };
  }
  if (!canCross)
    return rejectSolidTraceTrial(
      observation,
      "host-crossing-budget",
      [u, v],
      face,
    );
  const crossing = host.across(face, u, v);
  if (!crossing.success)
    return rejectSolidTraceTrial(observation, "host-crossing-refused", [u, v], face, crossing.errors);
  const next = crossing.value;
  if (next === null)
    return rejectSolidTraceTrial(observation, "host-open-boundary", [u, v], face);
  const surface: IAutoMovieSolidSurface | undefined = host.faces[next.face];
  if (surface === undefined)
    return rejectSolidTraceTrial(
      observation,
      "host-receiver-unavailable",
      [next.u, next.v],
      next.face,
    );
  const sample = AutoMovieEngineSolidDomain.jet(surface, next.u, next.v);
  return sample.value === null
    ? rejectSolidTraceTrial(
        observation,
        "host-jet-unavailable",
        [next.u, next.v],
        next.face,
        sample.success ? undefined : sample.errors,
      )
    : { ...next, crossed: true, jet: sample.value };
}
