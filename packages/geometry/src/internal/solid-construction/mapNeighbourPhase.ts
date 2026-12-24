import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";


/** Read the same directed phase share on the adjoining face. */
export function mapNeighbourPhase(
  n: IAutoMovieSolidCycle.INeighbour,
  share: number,
): number {
  return n.from[1] + share * (n.to[1] - n.from[1]);
}
