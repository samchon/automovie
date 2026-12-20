import { AutoMovieGeometryViewJointedPath } from "@automovie/geometry";
import type { IAutoMovieViewJointedPath } from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanResultReason } from "../../result/humanResultReason";

/**
 * The exact run ends of a jointed path: 0, the middle of every interior centre's turn, and the path's arclength.
 */
export function humanPathRunsJoints(
  centres: readonly AutoMovieHumanPathRuns.V3[],
  halves: readonly number[],
): number[] {
  const pathResult = AutoMovieGeometryViewJointedPath.prepare(
    centres.map((c: AutoMovieHumanPathRuns.V3): [number, number, number] => [
      c[0]!,
      c[1]!,
      c[2]!,
    ]),
    halves,
  );
  if (!pathResult.success)
    throw new Error("path runs: " + humanResultReason(pathResult));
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
