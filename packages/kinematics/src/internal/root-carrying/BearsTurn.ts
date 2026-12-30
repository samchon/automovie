import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassGroup } from "../mass-leading/IMassGroup";

/**
 * Whether the contacts of a phase bear at a second that the root turns faster by `change`, degrees per second squared in the world.
 *
 * @param windup Where the turn ends, and whether it lies behind that second or before it.
 */
export type BearsTurn = ((
  phase: IMassGroup.IPhase,
  second: number,
  windup: { readonly edge: number; readonly sign: 1 | -1 },
  change: IAutoMovieVector3,
) => boolean) & {
  /** The changes of force and moment in the longest candidate, on the side of the support. */
  readonly knots?: (edge: number, sign: 1 | -1, length: number) => readonly number[] | ReadonlySet<number>;
};
