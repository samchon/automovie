import type { IMotionPreparedValue } from "../../internal/phase-clock/IMotionPreparedValue";

/*
 * A value a plan solves when it is prepared
 * (`IAutoMovieMotionHumanActionPlan.prepare`): the prepare-time geometry of a
 * law whose shape reads what the performance resolves around it (a partner as
 * shown, a committed stop).
 *
 * Before the plan is prepared, while the performance still places actions, a
 * read builds the value from what is placed so far. Once prepared, every read
 * returns the value `prepare` solved until `clear` drops it.
 * Parameter build: Builds the value from what the performance holds now.
 * Parameter reentry: Makes the error a read inside its own build throws (the value
 * read back while it is being built), if the build can recurse.
 * Returns: The value's reader.
 */
export function motionPrepared<T>(
  build: () => T,
  reentry?: () => Error,
): IMotionPreparedValue<T> {
  let solved: T | undefined;
  let building: boolean = false;
  function make(): T {
    if (building && reentry !== undefined) throw reentry();
    building = true;
    try {
      return build();
    } finally {
      building = false;
    }
  }
  return {
    read: (): T => solved ?? make(),
    prepare: (): T => {
      solved = undefined;
      const value: T = make();
      solved = value;
      return value;
    },
    clear: (): void => {
      solved = undefined;
    },
  };
}
