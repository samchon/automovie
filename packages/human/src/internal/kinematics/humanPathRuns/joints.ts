import { AutoMovieEngineViewJointedPath } from "@automovie/engine";
import type { IAutoMovieViewJointedPath } from "@automovie/interface";

import type { V3 } from "./V3";

export function joints(centres: readonly V3[], halves: readonly number[]): number[] {
  const pathResult = AutoMovieEngineViewJointedPath.prepare(
    centres.map((c: V3): [number, number, number] => [c[0]!, c[1]!, c[2]!]),
    halves,
  );
  if (!pathResult.success) throw new Error("path runs: " + pathResult.reason);
  const path = pathResult.value;
  const turns: IAutoMovieViewJointedPath.ITurn[] = path.turns;
  const last: IAutoMovieViewJointedPath.ITurn | undefined = turns.at(-1);
  const end: number = last === undefined
    ? path.lengths[0]!
    : last.start + 2 * last.half + path.lengths.at(-1)! - last.setback;
  return [
    0,
    ...turns.map((turn: IAutoMovieViewJointedPath.ITurn): number => turn.start + turn.half),
    end,
  ];
}
