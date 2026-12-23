import { AutoMovieGeometrySolidTraceOperations } from "../../operations/AutoMovieGeometrySolidTraceOperations";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";
import { rejectSolidTraceTrial } from "../solid-trace/rejectSolidTraceTrial";

import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";
import type { ISolidTraceTrial1 } from "./ISolidTraceTrial1";
import type { ISolidTraceTrialWarning } from "./ISolidTraceTrialWarning";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const solidDomainContains = AutoMovieGeometrySolidTraceOperations.solidDomainContains;

/** Evaluate one host-atlas trial using first-order (`D1`) derivatives only. */
export function solidTraceTrial1(
  host: IAutoMovieSolidAtlas,
  face: number,
  u: number,
  v: number,
  canCross: boolean,
  observation?: AutoMovieGeometrySolidTraceSolve.IObservation,
  warning?: ISolidTraceTrialWarning,
): ISolidTraceTrial1 | null {
  if (observation !== undefined) observation.trial = null;
  const current: IAutoMovieSolidSurface | undefined = host.faces[face];
  if (current === undefined)
    return rejectSolidTraceTrial(
      observation,
      "invalid-host-chart",
      [u, v],
      face,
    );
  if (solidDomainContains(current, u)) {
    const sample: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
      current,
      u,
      v,
    );
    if (
      warning !== undefined &&
      sample.warnings !== undefined &&
      sample.warnings.length > 0
    )
      warning.warned = true;
    return sample.value === null
      ? rejectSolidTraceTrial(
          observation,
          "host-jet-unavailable",
          [u, v],
          face,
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
  const crossing: ReturnType<IAutoMovieSolidAtlas["across"]> = host.across(
    face,
    u,
    v,
  );
  if (!crossing.success)
    return rejectSolidTraceTrial(
      observation,
      "host-crossing-refused",
      [u, v],
      face,
      crossing.errors,
    );
  const next: typeof crossing.value = crossing.value;
  if (next === null)
    return rejectSolidTraceTrial(
      observation,
      "host-open-boundary",
      [u, v],
      face,
    );
  const surface: IAutoMovieSolidSurface | undefined = host.faces[next.face];
  if (surface === undefined)
    return rejectSolidTraceTrial(
      observation,
      "host-receiver-unavailable",
      [next.u, next.v],
      next.face,
    );
  const sample: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
    surface,
    next.u,
    next.v,
  );
  if (
    warning !== undefined &&
    sample.warnings !== undefined &&
    sample.warnings.length > 0
  )
    warning.warned = true;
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
