import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";

import { admitArchetypeMassRecord } from "./admitArchetypeMassRecord";

/**
 * Finish each complete tensor sum before deciding output representability.
 *
 * @param value Total mass, kilograms.
 * @param centre Common centre, metres.
 * @param terms Each axis component's contributions, kg m², in reduction order.
 * @returns One admitted mass-property record.
 * @throws {Error} For an unrepresentable final tensor or an unsupported final
 *   record.
 */
export function finishArchetypeMassRecord(
  value: number,
  centre: IAutoMovieVector3,
  terms: Record<keyof AutoMovieArchetypeMass.IInertia, readonly number[]>,
): AutoMovieArchetypeMass.IProperties {
  const result: AutoMovieArchetypeMass.IProperties = {
    mass: value,
    centerOfMass: centre,
    inertia: {
      xx: sumArchetypeMassArithmetic(terms.xx),
      yy: sumArchetypeMassArithmetic(terms.yy),
      zz: sumArchetypeMassArithmetic(terms.zz),
      xy: sumArchetypeMassArithmetic(terms.xy),
      xz: sumArchetypeMassArithmetic(terms.xz),
      yz: sumArchetypeMassArithmetic(terms.yz),
    },
  };
  if (
    Object.values(result.inertia).some(
      (moment: number): boolean => Math.abs(moment) === Infinity,
    )
  )
    throw new Error("The complete inertia tensor is not representable");

  admitArchetypeMassRecord(result);
  return result;
}
