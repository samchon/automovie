import type { AutoMovieArchetypeMass } from "../../../core/AutoMovieArchetypeMass";

import { mass } from "./mass";

/**
 * Admit a record with nonnegative coordinate-axis moments.
 * Parameter properties: SI mass, centre in metres and tensor in kg m².
 * For unsupported mass, centre or tensor components.
 */
export function admit(properties: AutoMovieArchetypeMass.IProperties): void {
  mass(properties.mass);
  const inertia: AutoMovieArchetypeMass.IInertia = properties.inertia;
  if (inertia.xx < 0 || inertia.yy < 0 || inertia.zz < 0)
    throw new Error(
      "Mass properties need nonnegative principal-axis moments",
    );
}
