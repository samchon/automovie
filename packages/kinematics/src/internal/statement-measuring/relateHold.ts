import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { IAskedRange } from "./IAskedRange";
import type { IComparison } from "./IComparison";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { StatementAsk } from "./StatementAsk";
import { compareFrames } from "./compareFrames";
import { heightOver } from "./heightOver";
import { moveFrameColumns } from "./moveFrameColumns";
import { offsetMoved } from "./offsetMoved";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * The six numbers between both sides of a relation or of a goal at one pose.
 *
 * Of two surfaces the second one is read after half a turn about its own `+X`, so all six
 * are 0 where both lie on each other. `y` is then their distance, and `x` and `z` are the
 * place of the second frame, from which a slip is counted.
 */
export function relateHold(
  scene: IMeasuringScene,
  { a, b, surfaces }: Extract<StatementAsk, { readonly type: "hold" }>,
  asked: readonly (IAskedRange | null)[] | null,
): IAutoMovieStagingResult<IComparison> {
  const first: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(scene, a);
  if (!first.success) return first;
  const second: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(scene, b);
  if (!second.success) return second;
  if (surfaces === null) return { success: true, value: compareFrames(first.value, second.value, asked) };

  const seen: IComparison = compareFrames(first.value, offsetMoved(second.value, ORIGIN, { x: 1, y: 0, z: 0, w: 0 }), asked);
  if (surfaces.height === null) return { success: true, value: seen };
  const { plane, over } = surfaces.height;
  const height: IComparison = plane === "a" ? heightOver(first.value, second.value, over) : heightOver(second.value, first.value, over);
  const value: Float64Array = seen.value.slice();
  value[1] = height.value[0]!;
  return { success: true, value: { ...seen, value, change: seen.change.map((row, axis: number) => (axis === 1 ? height.change[0]! : row)) } };
}
