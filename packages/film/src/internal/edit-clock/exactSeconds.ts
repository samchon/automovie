import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IRatio } from "./IRatio";
import { ratio } from "./ratio";

export function exactSeconds(seconds: number): IRatio {
  if (Number.isSafeInteger(seconds)) return { n: BigInt(seconds), d: 1n };
  const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
    [seconds, 1],
  );
  return ratio(grid[0]!, grid[1]!);
}
