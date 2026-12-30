import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { MOST_COPIES } from "../authored-measures/MOST_COPIES";

/** A profile supplies the whole animal. Its skeleton, contacts and mass need a valid first link. */
export function profiledAnimal<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  count: IAutoMovieModelDeclaration.IGroup<D>["count"],
): IAutoMovieModelDeclaration<Id, D> {
  const {
    parts, connections, fits, joints, sites, rig, bends, formings, physics, drawings, groups, ...header
  } = model;
  return {
    ...header,
    parts: [],
    connections: [],
    physics: null,
    groups: [{
      index: "profile",
      count: { most: MOST_COPIES, ...count },
      atFirst: {
        parts, connections, fits, joints, sites, rig, bends, formings, drawings, groups,
        physics: physics ?? undefined,
      },
    }],
  };
}
