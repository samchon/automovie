import { prepareReadHumanArmKnots } from "./prepareReadHumanArmKnots";

/**
 * Sample a local repair against the original clock. An interior end inherits
 * the original curve's central tangent. A true end keeps its rest tangent.
 * The caller admits the resulting grid after joining it to the outside rows.
 * Parameter times: The solved interval's ordered knot seconds.
 * Parameter grid: The whole laid trajectory's frame seconds.
 * Parameter laid: The original coordinates used to measure each join's tangent.
 * Parameter from: The first frame of the repair.
 * Parameter to: The last frame of the repair.
 * Returns: The reader of the repair's frame rows, including both unchanged
 * endpoint poses, at each arm's solved coordinates at those knots.
 */
export function prepareSpliceHumanArmKnots(
  times: readonly number[],
  grid: readonly number[],
  laid: readonly (readonly (readonly number[])[])[],
  from: number,
  to: number,
): (x: readonly (readonly (readonly number[])[])[]) => number[][][] {
  const read: ReturnType<typeof prepareReadHumanArmKnots> = prepareReadHumanArmKnots(
    times,
    grid.slice(from, to + 1),
  );
  // Each interior end's join: what each arm's row gains at each of its
  // frames, in the order the ends are joined.
  const joins: readonly IJoin[] = [from, to].flatMap(
    (endpoint: number): IJoin[] => {
      if (endpoint === 0 || endpoint === grid.length - 1) return [];
      const start: boolean = endpoint === from;

      const edge: number = start ? times[1]! : times[times.length - 2]!;
      const width: number = Math.abs(edge - grid[endpoint]!);
      const dt: number = grid[endpoint + 1]! - grid[endpoint - 1]!;
      const out: IJoin[] = [];
      for (
        let g: number = start ? from + 1 : to - 1;
        start ? grid[g]! < edge : grid[g]! > edge;
        g += start ? 1 : -1
      ) {
        const u: number = (grid[g]! - grid[endpoint]!) / width;
        const basis: number = width * u * (1 - Math.abs(u)) ** 2;
        out.push({
          row: g - from,
          gains: laid.map((source: readonly (readonly number[])[]): number[] =>
            source[endpoint + 1]!.map(
              (value: number, d: number): number =>
                (basis * (value - source[endpoint - 1]![d]!)) / dt,
            ),
          ),
        });
      }
      return out;
    },
  );
  return (x: readonly (readonly (readonly number[])[])[]): number[][][] => {
    const played: number[][][] = read(x);
    for (const { row, gains } of joins)
      played.forEach((arm: number[][], a: number): void => {
        const own: number[] = arm[row]!;
        for (let d: number = 0; d < own.length; ++d) own[d]! += gains[a]![d]!;
      });
    return played;
  };
}

/**
 * What joining a repair to the original curve adds at one of its frames.
 */
interface IJoin {
  /*
   * The frame's row in the repair.
   */
  row: number;

  /*
   * Each arm's gain of each coordinate.
   */
  gains: readonly (readonly number[])[];
}
