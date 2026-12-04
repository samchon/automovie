import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { ArchetypeMassArithmetic } from "./ArchetypeMassArithmetic";

/*
 * Admission and final reduction of a mass-property record.
 */
export namespace ArchetypeMassRecord {
  /*
   * Admit total body mass before allocation or a moment calculation.
   * Parameter value: Total mass, kilograms.
   * Unless mass is positive.
   */
  export function mass(value: number): void {
    if (value <= 0)
      throw new Error("Mass properties need a positive total mass");
  }

  /*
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

  /*
   * Finish each complete tensor sum before deciding output representability.
   * Parameter value: Total mass, kilograms.
   * Parameter centre: Common centre, metres.
   * Parameter terms: Each axis component's contributions, kg m², in reduction
   * order.
   * Returns: One admitted mass-property record.
   * For an unrepresentable final tensor or an unsupported final record.
   */
  export function finish(
    value: number,
    centre: IAutoMovieVector3,
    terms: Record<keyof AutoMovieArchetypeMass.IInertia, readonly number[]>,
  ): AutoMovieArchetypeMass.IProperties {
    const result: AutoMovieArchetypeMass.IProperties = {
      mass: value,
      centerOfMass: centre,
      inertia: {
        xx: ArchetypeMassArithmetic.sum(terms.xx),
        yy: ArchetypeMassArithmetic.sum(terms.yy),
        zz: ArchetypeMassArithmetic.sum(terms.zz),
        xy: ArchetypeMassArithmetic.sum(terms.xy),
        xz: ArchetypeMassArithmetic.sum(terms.xz),
        yz: ArchetypeMassArithmetic.sum(terms.yz),
      },
    };
    if (
      Object.values(result.inertia).some(
        (moment: number): boolean => Math.abs(moment) === Infinity,
      )
    )
      throw new Error("The complete inertia tensor is not representable");

    admit(result);
    return result;
  }
}
