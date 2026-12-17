import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { massArchetypeMassRecord } from "./massArchetypeMassRecord";

/**
 * Admit a record with nonnegative coordinate-axis moments.
 *
 * @param properties SI mass, centre in metres and tensor in kg m².
 * @throws {Error} For unsupported mass, centre or tensor components.
 */
export function admitArchetypeMassRecord(
  properties: AutoMovieArchetypeMass.IProperties,
): void {
  massArchetypeMassRecord(properties.mass);
  const inertia: AutoMovieArchetypeMass.IInertia = properties.inertia;
  if (inertia.xx < 0 || inertia.yy < 0 || inertia.zz < 0)
    throw new Error(
      "Mass properties need nonnegative principal-axis moments",
    );
}
