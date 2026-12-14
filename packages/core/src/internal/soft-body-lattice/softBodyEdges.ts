import type { ISoftBodyEdge } from "./ISoftBodyEdge";
import { SOFT_BODY_NEIGHBOURS } from "./SOFT_BODY_NEIGHBOURS";
import { softBodyNeighbourOf } from "./softBodyNeighbourOf";

/**
 * Each particle's lattice edges in neighbour order, a missing one left out.
 */
export function softBodyEdges(
  columns: number,
  rows: number,
  restLength: ArrayLike<number>,
): ISoftBodyEdge[][] {
  const out: ISoftBodyEdge[][] = [];
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column) {
      const particle: number = row * columns + column;
      out.push(
        SOFT_BODY_NEIGHBOURS.flatMap(
          (neighbour, at: number): ISoftBodyEdge[] => {
            const slot: number =
              particle * SOFT_BODY_NEIGHBOURS.length + at;
            const rest: number = restLength[slot]!;
            return rest < 0
              ? []
              : [
                  {
                    at,
                    slot,
                    other: softBodyNeighbourOf(
                      columns,
                      rows,
                      column,
                      row,
                      at,
                    ),
                    rest,
                    family: neighbour[2],
                  },
                ];
          },
        ),
      );
    }
  return out;
}
