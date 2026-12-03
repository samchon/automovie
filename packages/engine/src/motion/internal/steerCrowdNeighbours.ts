import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";

/*
 * One agent's cell.
 */
interface ICell {
  agent: number;
  ix: number;
  iz: number;
  key: number;
}

/*
 * Companion types of steerCrowdNeighbours.
 */
export namespace steerCrowdNeighbours {
  /*
   * The agents other than agent `k` in its cell and the eight around it,
   * ascending.
   */
  export type Query = (k: number) => number[];

  /*
   * One cell's integer key, unique while both coordinates lie within `OFFSET`
   * of zero; the product stays below 2^42, inside the exact integers.
   * Parameter ix: The cell's x coordinate.
   * Parameter iz: The cell's z coordinate.
   * Returns: The key.
   */
  export function key(ix: number, iz: number): number {
    return (ix + OFFSET) * (2 * OFFSET) + (iz + OFFSET);
  }

  /*
   * Cell coordinates within this offset of zero key uniquely: a crowd spans far
   * fewer cells.
   */
  const OFFSET: number = 1 << 20;

  /*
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
  ): (x: readonly number[], cell: number) => steerCrowdNeighbours.Query {
    const agents: readonly number[] = Array.from(
      { length: n },
      (_: unknown, j: number): number => j,
    );
    return (x: readonly number[], cell: number): steerCrowdNeighbours.Query => {
      const cells: readonly ICell[] = agents.map((j: number): ICell => {
        const ix: number = Math.floor(x[4 * j]! / cell);
        const iz: number = Math.floor(x[4 * j + 1]! / cell);
        return { agent: j, ix, iz, key: steerCrowdNeighbours.key(ix, iz) };
      });

      // The agents in cell order, so one cell's agents stand together.
      const order: readonly ICell[] = [...cells].sort(
        (a: ICell, b: ICell): number => a.key - b.key || a.agent - b.agent,
      );
      const firstOf: (key: number) => number =
        AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
          n,
          (index: number): number => order[index]!.key,
        );
      return (k: number): number[] => {
        const { ix, iz }: ICell = cells[k]!;
        const found: number[] = [];
        for (let a: number = -1; a <= 1; ++a)
          for (let b: number = -1; b <= 1; ++b) {
            const key: number = steerCrowdNeighbours.key(ix + a, iz + b);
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
}
