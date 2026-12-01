import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type { IAutoMovieMotionModifier } from "@automovie/interface";

import { motionPreparedBranch } from "./motionPrepared";

/*
 * What another performer looks like to a modifier that reads them: their
 * posture through their modifier stages strictly before the reading
 * modifier's own, at that second (the base, the primitives and the modifiers
 * of earlier stages), never the reading stage or a later one.
 *
 * Two performers' modifiers that read each other (two looks meeting, two
 * hands on each other) would otherwise read each other's stacks without end;
 * the stage order is fixed (warp, balance, aim, reach, clear, layer,
 * contact), so each nested read sees strictly fewer stages and the reads end.
 * A read of a performer's own body is the posture so far and is not capped;
 * primitives and bases that read a partner are not capped either.
 *
 * The cap is the scope of one synchronous read: the act's stack marks the
 * stage of the modifier it is writing (`writing`), the frame scope runs a read
 * of another performer under that stage (`beneath`), and every act the read
 * evaluates leaves out the modifiers the cap excludes (`admits`). A capped
 * read runs in its own provisional scope (`motionPreparedBranch`), so its
 * partial postures never stand in for full ones.
 */

/*
 * Runs a read of another performer beneath the stage that reads, if a
 * modifier is reading; as it is otherwise.
 */
export function humanStageCapBeneath<T>(read: () => T): T {
  if (reading === undefined) return read();
  const outer: number = cap;
  const by: number = reading;
  cap = Math.min(cap, by);
  reading = undefined;
  try {
    return motionPreparedBranch(read);
  } finally {
    cap = outer;
    reading = by;
  }
}

/*
 * The rank of the stage whose modifier is being written, if any.
 */
let reading: number | undefined;

/*
 * The first rank no act may run under the read in progress.
 */
let cap: number = Number.POSITIVE_INFINITY;

/*
 * A stage's place in the fixed run order.
 */
function rank(stage: IAutoMovieMotionModifier.Stage): number {
  return AutoMovieEngineMotionStack.STAGES.indexOf(stage);
}
