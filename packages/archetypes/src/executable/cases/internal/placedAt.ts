import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArchetypePromise } from "../IArchetypePromise";

/**
 * The promises that a site's frame origin lies at this point of the model's
 * space: one per axis the point states.
 *
 * @param site The site's or joint's id.
 * @param at The point, metres; an axis left out is not stated.
 * @param within Largest allowed distance from it, metres.
 */
export function placedAt(
  site: string,
  at: Readonly<Partial<IAutoMovieVector3>>,
  within: number = 1e-9,
): IArchetypePromise[] {
  return (["x", "y", "z"] as const)
    .filter((axis) => at[axis] !== undefined)
    .map(
      (axis): IArchetypePromise => ({
        name: `${site} lies at ${axis} = ${at[axis]}`,
        read: {
          type: "distance",
          from: { at: {} },
          to: { site },
          along: axis,
        },
        equals: at[axis] as number,
        within,
      }),
    );
}
