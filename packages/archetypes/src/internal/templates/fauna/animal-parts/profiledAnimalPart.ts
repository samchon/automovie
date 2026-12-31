import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";

/** Keep just the base frame if the stated profile cannot support the chain. */
export function profiledAnimalPart(
  assembly: IAutoMoviePartAssembly,
  count: IAutoMoviePartAssembly.IGroup["count"],
): IAutoMoviePartAssembly {
  const { base, totalKg, uses, joins, ports, sites, controls, rig } = assembly;
  const { [base]: root, ...members } = uses;
  const { base: origin, ...contacts } = ports!;
  return AutoMovieArchetypePart.assemble({
    base,
    uses: { [base]: root! },
    joins: {},
    ports: { base: origin! },
    groups: [{
      index: "station",
      count: { most: MOST_COPIES, ...count },
      atFirst: { uses: members, joins, ports: contacts, sites, controls, rig, totalKg },
    }],
  });
}
