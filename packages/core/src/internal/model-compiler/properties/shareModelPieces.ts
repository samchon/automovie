import type { IAutoMovieModelPhysics } from "@automovie/interface";

/**
 * The physics of one of several equal things weighed together.
 *
 * Their extensive total is the number of them times one's, as `nParallel` of the
 * Modelica Standard Library `7ac7a113d1` (`Modelica/Fluid/Pipes.mo`,
 * `PartialStraightPipe`) gives `V = crossArea * length * nParallel`, so one takes
 * the total over their number.
 *
 * @throws {Error} If their number is no positive whole one, or no mass is stated.
 */
export function shareModelPieces(
  physics: IAutoMovieModelPhysics,
): IAutoMovieModelPhysics {
  const { pieces, ...one } = physics;
  if (pieces === undefined) return physics;
  if (!(Number.isSafeInteger(pieces) && pieces >= 1))
    throw new Error(`nothing is one of ${pieces} pieces`);
  if (one.mass === undefined)
    throw new Error("its pieces share a stated mass, so state it");
  return { ...one, mass: one.mass / pieces };
}
