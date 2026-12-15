import { AutoMovieCoreKeyframeSearch } from "../../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { ICell } from "./ICell";
import type { Query as SteerCrowdNeighboursQuery } from "./Query";
import { key as steerCrowdNeighboursKey } from "./key";

/**
 * The uniform grid a crowd evaluation finds each agent's neighbours with: the
 * stacked state's positions bucketed into square cells of one side, so every
 * agent within that side of another lies in its own cell or one of the eight
 * around it (the uniform-grid neighbour search of particle and crowd
 * simulation; Teschner, Heidelberger, Muller, Pomeranets and Gross 2003,
 * "Optimized spatial hashing for collision detection of deformable objects").
 * Parameter n: The number of agents.
 * Returns: A reader of the query, by the stacked state `[x, z, vx, vz]` per
 * agent, metres and metres per second, and the cell's side, metres: the largest
 * distance any query must reach; finite and positive.
 */
export function prepareSteerCrowdNeighbours(
  n: number,
): (x: readonly number[], cell: number) => SteerCrowdNeighboursQuery {
  const agents: readonly number[] = Array.from(
    { length: n },
    (_: unknown, j: number): number => j,
  );
  return (x: readonly number[], cell: number): SteerCrowdNeighboursQuery => {
    const cells: readonly ICell[] = agents.map((j: number): ICell => {
      const ix: number = Math.floor(x[4 * j]! / cell);
      const iz: number = Math.floor(x[4 * j + 1]! / cell);
      return { agent: j, ix, iz, key: steerCrowdNeighboursKey(ix, iz) };
    });

    // The agents in cell order, so one cell's agents stand together.
    const order: readonly ICell[] = [...cells].sort(
      (a: ICell, b: ICell): number => a.key - b.key || a.agent - b.agent,
    );
    const firstOf: (key: number) => number =
      AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
        n,
        (index: number): number => order[index]!.key,
      );
    return (k: number): number[] => {
      const { ix, iz }: ICell = cells[k]!;
      const found: number[] = [];
      for (let a: number = -1; a <= 1; ++a)
        for (let b: number = -1; b <= 1; ++b) {
          const key: number = steerCrowdNeighboursKey(ix + a, iz + b);
          for (
            let index: number = firstOf(key);
            index < n && order[index]!.key === key;
            ++index
          )
            if (order[index]!.agent !== k) found.push(order[index]!.agent);
        }
      return found.sort((a: number, b: number): number => a - b);
    };
  };
}
