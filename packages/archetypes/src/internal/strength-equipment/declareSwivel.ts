import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The three hinges in series by which a line turns any way about the point it
 * leaves, each a whole turn either way: about the vertical, about a level axis
 * that lifts it, and about its own direction at rest.
 *
 * @param ids The ids of the three hinges, in that order from the root.
 * @param lift The level axis; a positive turn about it lifts the line.
 * @param line The line's direction at rest.
 * @param rides What carries the first hinge.
 * @returns Each hinge's axis, a direction square to it and what carries it.
 */
export function declareSwivel<Id extends string>(
  ids: { readonly swing: Id; readonly aim: Id; readonly twist: Id },
  lift: IAutoMovieVector3,
  line: IAutoMovieVector3,
  rides: Id | null,
): readonly {
  readonly id: Id;
  readonly facing: { readonly out: IAutoMovieVector3; readonly along: IAutoMovieVector3 };
  readonly travel: number;
  readonly reverse: number;
  readonly rides: Id | null;
}[] {
  const up = { x: 0, y: 1, z: 0 };
  const turn = { travel: 180, reverse: 180 };
  return [
    { id: ids.swing, facing: { out: up, along: lift }, ...turn, rides },
    { id: ids.aim, facing: { out: lift, along: up }, ...turn, rides: ids.swing },
    {
      id: ids.twist,
      facing: { out: line, along: lift },
      ...turn,
      rides: ids.aim,
    },
  ];
}
