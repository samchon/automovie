import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type { IAutoMovieMotionModifier } from "@automovie/interface";

import { motionPrepared } from "./motionPrepared";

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
 * read runs in its own provisional scope (`motionPrepared.branch`), so its
 * partial postures never stand in for full ones.
 */
export namespace motionHumanStageCap {
  /*
   * Runs a modifier's write or preparation with its stage marked as the
   * stage that reads.
   */
  export function writing<T>(
    stage: IAutoMovieMotionModifier.Stage,
    write: () => T,
  ): T {
    const was: number | undefined = reading;
    reading = rank(stage);
    try {
      return write();
    } finally {
      reading = was;
    }
  }

  /*
   * Runs a read of another performer beneath the stage that reads, if a
   * modifier is reading; as it is otherwise.
   */
  export function beneath<T>(read: () => T): T {
    if (reading === undefined) return read();
    const outer: number = cap;
    const by: number = reading;
    cap = Math.min(cap, by);
    reading = undefined;
    try {
      return motionPrepared.branch(read);
    } finally {
      cap = outer;
      reading = by;
    }
  }

  /*
   * Whether a modifier of a stage runs under the cap in force.
   */
  export function admits(stage: IAutoMovieMotionModifier.Stage): boolean {
    return rank(stage) < cap;
  }

  /*
   * Whether a cap is in force.
   */
  export function capped(): boolean {
    return cap !== Number.POSITIVE_INFINITY;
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
