import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";

type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** Hold the buckle end of thirty-two links and carry the keeper around the waist. */
export function beltClosure<D extends string>(
  east: Measure<D>,
  west: Measure<D>,
  breadth: Measure<D>,
  depth: Measure<D>,
  thickness: Measure<D>,
) {
  return {
    bend: {
      id: "closing",
      about: { x: 0, y: 0, z: 1 },
      wrap: { along: breadth, across: depth, thickness },
      longest: { operator: "/", left: difference<D>(east, west), right: 32 },
      halvings: 5,
      held: "last",
      by: { coordinate: { of: "closed" }, full: 1 },
      carries: ["keeper"],
    },
    rig: {
      channels: [{ id: "closed", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    },
  } as const;
}
