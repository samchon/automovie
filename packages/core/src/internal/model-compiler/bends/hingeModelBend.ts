import type { IAutoMovieModelJointTravel } from "@automovie/interface";

import type { IModelBend } from "./IModelBend";

/**
 * The hinges of a bending bar, one fewer than its links, as
 * `ModelBuilder.add_rod` of Newton `f895949fd4` (`newton/_src/sim/builder.py`)
 * joins an open chain. They are listed from the fixed link on, so that each rides
 * one before it.
 */
export function hingeModelBend(bend: IModelBend): IAutoMovieModelJointTravel[] {
  const { declared, links, link, turn } = bend;
  const { id, part, about } = declared;
  return Array.from(
    { length: links - 1 },
    (_: unknown, i: number): IAutoMovieModelJointTravel => {
      const k: number = links - 1 - i;
      return {
        id: `${id}${k}`,
        kind: "hinge",
        at: {
          part,
          align: { y: "min" },
          offset: { y: k * link },
          facing: { out: about, along: "y" },
        },
        travel: turn,
        reverse: turn,
        carries: [`${part}-${k - 1}`],
        rides: i === 0 ? null : `${id}${k + 1}`,
      };
    },
  );
}
