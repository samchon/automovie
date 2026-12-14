import type {
  IAutoMovieSoftAerodynamics,
  IAutoMovieSoftBodyDomain,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { prepareWindField } from "../wind/prepareWindField";
import { validateSoftNumeric } from "./validateSoftNumeric";

/**
 * Admit a domain's aerodynamics: a sheet of at least two columns and two rows,
 * coefficients not negative, and an admissible wind field.
 */
export function validateSoftAerodynamics(
  out: IAutoMovieViolationAppendSink,
  root: string,
  domain: IAutoMovieSoftBodyDomain,
): void {
  const aero: IAutoMovieSoftAerodynamics | null = domain.aerodynamics ?? null;
  if (aero === null) return;
  if (domain.lattice.columns < 2 || domain.lattice.rows < 2)
    out.push(
      "range",
      `${root}.lattice`,
      "aerodynamics needs a sheet with at least two columns and two rows",
      domain.lattice,
    );
  for (const coefficient of ["drag", "lift"] as const)
    validateSoftNumeric(
      out,
      `${root}.aerodynamics.${coefficient}`,
      `aerodynamic ${coefficient} coefficient`,
      aero[coefficient],
      0,
      false,
      Infinity,
    );
  const wind: ReturnType<typeof prepareWindField> =
    prepareWindField(aero.wind);
  if (!wind.success)
    out.push(
      "range",
      `${root}.aerodynamics.wind.${wind.axis}`,
      wind.fix,
      wind.value,
    );
}
