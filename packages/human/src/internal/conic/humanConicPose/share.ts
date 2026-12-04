import { AutoMovieEngineViewJointedPath } from "@automovie/engine";

export function share(angle: number): number {
  if (angle === 0) return 1;
  const madeResult = AutoMovieEngineViewJointedPath.prepare(
    [
      [-1e6, 0, 0],
      [0, 0, 0],
      [1e6 * Math.cos(angle), 1e6 * Math.sin(angle), 0],
    ],
    [1],
  );
  if (!madeResult.success)
    throw new Error("pose: no turn of " + angle + " rad: " + madeResult.reason);
  const made = madeResult.value;
  return made.turns[0]!.setback;
}
