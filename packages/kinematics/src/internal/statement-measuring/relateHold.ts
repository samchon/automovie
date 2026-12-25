import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { addWarnings } from "../staged-answers/addWarnings";
import type { IAskedRange } from "./IAskedRange";
import type { IComparison } from "./IComparison";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { StatementAsk } from "./StatementAsk";
import { compareFrames } from "./compareFrames";
import { heightOver } from "./heightOver";
import { moveFrameColumns } from "./moveFrameColumns";
import { offsetMoved } from "./offsetMoved";
import { slipOver } from "./slipOver";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * The six numbers between both sides of a relation or of a goal at one pose.
 *
 * Of two surfaces the second one is read after half a turn about its own `+X`, so all six
 * are 0 where both lie on each other. `y` is then their distance, and `x` and `z` are the
 * place of the second frame, from which a slip is counted, or the slip itself where one of
 * both is round.
 */
export function relateHold(
  scene: IMeasuringScene,
  { a, b, surfaces }: Extract<StatementAsk, { readonly type: "hold" }>,
  asked: readonly (IAskedRange | null)[] | null,
): IAutoMovieStagingResult<IComparison> {
  const first: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
    scene,
    a,
  );
  if (!first.success) return first;
  const second: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
    scene,
    b,
  );
  if (!second.success) return second;
  if (surfaces === null)
    return addWarnings({ success: true, value: compareFrames(first.value, second.value, asked) }, [first, second]);

  const seen: IComparison = compareFrames(
    first.value,
    offsetMoved(second.value, ORIGIN, { x: 1, y: 0, z: 0, w: 0 }),
    asked,
  );
  const { height, rolls } = surfaces;
  const value: Float64Array = seen.value.slice();
  const change: Float64Array[] = [...seen.change];
  const sides = (
    plane: "a" | "b",
  ): readonly [flat: IMovedFrame, over: IMovedFrame] => (plane === "a"
    ? [first.value, second.value]
    : [second.value, first.value]);
  if (height !== null) {
    const stands: IComparison = heightOver(...sides(height.plane), height);
    [value[1], change[1]] = [stands.value[0]!, stands.change[0]!];
  }
  if (rolls !== null) {
    const slip: IComparison = slipOver(...sides(rolls.plane), rolls);
    [value[0], value[2]] = [slip.value[0]!, slip.value[1]!];
    [change[0], change[2]] = [slip.change[0]!, slip.change[1]!];
  }
  return addWarnings({ success: true, value: { ...seen, value, change } }, [
    first,
    second,
  ]);
}
