import type { IMotionPreparedCounters } from "./IMotionPreparedCounters";
import type { IMotionPreparedValue } from "./IMotionPreparedValue";
/*
 * A value a plan solves when it is prepared
 * (`IAutoMovieMotionHumanActionPlan.prepare`): the prepare-time geometry of a
 * law whose shape reads what the performance resolves around it (a partner as
 * shown, a committed stop).
 *
 * Before the plan is prepared, while the performance still places actions, a
 * read builds the value from what is placed so far. A stable evaluation can
 * reuse its completed provisional values. Once prepared, every read returns
 * the value `prepare` solved. A change to a bound input clears the value.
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
    if (building && reentry !== undefined) {
      ++counted.reentries;
      throw reentry();
    }
    building = true;
    ++counted.builds;
    counted.depth = Math.max(counted.depth, ++nesting);
    try {
      return build();
    } catch (error) {
      ++counted.failures;
      throw error;
    } finally {
      --nesting;
      building = false;
    }
  }
  return {
    read: (): T => solved ?? motionPreparedProvisional(make),
    prepare: (): T => {
      solved = undefined;
      motionPreparedInvalidate();
      try {
        const value: T = make();
        solved = value;
        ++counted.prepared;
        return value;
      } finally {
        motionPreparedInvalidate();
      }
    },
    clear: (): void => {
      solved = undefined;
      motionPreparedInvalidate();
    },
  };
}

/* Register when this plan's displayed posture first needs preparation. */
export function motionPreparedOnDemand(
  plan: object,
  needs: (seconds: number) => boolean,
): void {
  demands.set(plan, needs);
}

/* Untagged plans keep their ordinary readiness at entry. */
export function motionPreparedNeeded(plan: object, seconds: number): boolean {
  return demands.get(plan)?.(seconds) ?? true;
}

/* Evaluate a stable view. A nested view can change what its caller sees. */
export function motionPreparedEvaluate<T>(read: () => T, stable: boolean): T {
  const outer: boolean = values !== undefined;
  const outermost: WeakSet<() => unknown> | undefined = scoped;
  values = stable ? new Map() : undefined;
  if (stable) scoped ??= new WeakSet();
  try {
    return read();
  } finally {
    values = outer ? new Map() : undefined;
    scoped = outermost;
  }
}

/* Give a changed view its own scope when evaluation is already active. */
export function motionPreparedBranch<T>(read: () => T): T {
  return values === undefined ? read() : motionPreparedEvaluate(read, true);
}

/* Release provisional values when a placement, stop or solve changes them. */
export function motionPreparedInvalidate(): void {
  if (values !== undefined) values = new Map();
}

/* A builder is unique to its value. Failed or changed reads publish nothing. */
export function motionPreparedProvisional<T>(build: () => T): T {
  const observed: typeof values = values;
  if (observed === undefined) {
    ++counted.cold;
    return build();
  }
  if (observed.has(build)) {
    ++counted.hits;
    return observed.get(build) as T;
  }
  // A builder that completed before in this outermost evaluation builds
  // again only after an invalidation released its value.
  if (scoped!.has(build)) ++counted.repeats;
  const built: T = build();
  scoped!.add(build);
  if (observed === values) observed.set(build, built);
  return built;
}

/* The counts since the last reset. */
export function motionPreparedCounters(): IMotionPreparedCounters {
  return { ...counted };
}

/* Start counting from zero. */
export function motionPreparedResetCounters(): void {
  counted = zero();
}

/* The completed geometry of the active synchronous evaluation. */
let values: Map<() => unknown, unknown> | undefined;

const demands: WeakMap<object, (seconds: number) => boolean> = new WeakMap();

/* The builders a provisional read completed in the outermost stable evaluation. */
let scoped: WeakSet<() => unknown> | undefined;

/* The builds in progress across every value. */
let nesting: number = 0;

let counted: IMotionPreparedCounters = zero();

function zero(): IMotionPreparedCounters {
  return {
    builds: 0,
    prepared: 0,
    cold: 0,
    hits: 0,
    repeats: 0,
    failures: 0,
    reentries: 0,
    depth: 0,
  };
}
