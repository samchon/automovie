import type { ISkinRequest } from "./ISkinRequest";
import type { ISolvedSkin } from "./ISolvedSkin";

/** Solves the surface of one skin at single poses. A result depends on its request alone. */
export interface ISkinSolver {
  /** Solve and light the surface with one set of joint transforms. */
  readonly draw: (request: ISkinRequest) => ISolvedSkin;

  /** Solve the positions of a pose. */
  readonly solve: (request: ISkinRequest) => ISolvedSkin;

  /** Add what the displacements do to the normals. Only a surface that is drawn needs them. */
  readonly light: (request: Pick<ISkinRequest, "bones">, solved: ISolvedSkin) => ISolvedSkin;
}
