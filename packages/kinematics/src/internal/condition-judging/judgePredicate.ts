import type {
  AutoMovieCompilerSide,
  IAutoMovieJudgement,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { listLeaves } from "../motion-measuring/listLeaves";
import { judgeLeaves } from "./judgeLeaves";
import { judgeTimes } from "./judgeTimes";
import { prepareLeaf } from "./prepareLeaf";

/** Tell when a predicate over the measures of a statement is true. */
export function judgePredicate(
  { context, readers, predicate, interval, side, first, given }: IQuestion,
): IAutoMovieJudgement {
  return judgeLeaves({
    predicate,
    interval,
    first,
    leaves: listLeaves(predicate).map((leaf) =>
      given(leaf)
        ? judgeTimes([], false, side)
        : prepareLeaf(context, readers, leaf, interval, side),
    ),
    time: context.staging.staging.tolerance.time,
  });
}

/** Everything that a predicate is judged from. */
interface IQuestion {
  readonly context: IMeasureContext;
  readonly readers: readonly IMeasureReader[];
  readonly predicate: IMeasurePredicate;

  /** Seconds inside the time of the motion. Equal ends ask for one instant. */
  readonly interval: IAutoMovieMotionInterval;

  /** From which side one instant is read. */
  readonly side: AutoMovieCompilerSide;

  /** Whether the first second at which it is true is asked. */
  readonly first: boolean;

  /** Whether a leaf counts as true whatever is read. */
  readonly given: (leaf: IPredicateLeaf) => boolean;
}
