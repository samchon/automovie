import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

/** 1 GiB bounded SIEVE shared store for immutable test-fixture queries across a worker run. */
const CAPACITY: number = 1024 * 1024 * 1024;
const VERSION: string = "human-test-shared-v2";

let active: IAutoMovieCompilerSharedStore | undefined;
let leases: number = 0;
let exitHookRegistered: boolean = false;

function closeOnExit(): void {
  exitHookRegistered = false;
  humanTestSharedStore.close();
}

/**
 * Bounded run-fixture owner for `@automovie/compiler`'s shared invariant store
 * used by unit tests.
 *
 * Pair `acquire()` in `beforeAll` (or `try`) with `release()` in `afterAll`
 * (or `finally`). The bounded store stays warm across sequential leased suites
 * in the same worker process and closes deterministically on worker exit or
 * explicit `close()`. Outside an active lease (`leases === 0`), `current()`
 * returns `undefined` so unleased cold, mutation and registration tests never
 * read from or populate the shared store.
 */
export const humanTestSharedStore: {
  acquire(): IAutoMovieCompilerSharedStore;
  release(): void;
  current(): IAutoMovieCompilerSharedStore | undefined;
  close(): void;
} = {
  acquire(): IAutoMovieCompilerSharedStore {
    if (active === undefined) {
      active = AutoMovieCompiler.createSharedStore({
        capacity: CAPACITY,
        version: VERSION,
      });
      if (!exitHookRegistered) {
        exitHookRegistered = true;
        process.once("beforeExit", closeOnExit);
      }
    }
    ++leases;
    return active;
  },
  release(): void {
    if (leases <= 0) return;
    --leases;
  },
  current(): IAutoMovieCompilerSharedStore | undefined {
    return leases > 0 ? active : undefined;
  },
  close(): void {
    leases = 0;
    if (exitHookRegistered) {
      exitHookRegistered = false;
      process.off("beforeExit", closeOnExit);
    }
    if (active !== undefined) {
      const closing: IAutoMovieCompilerSharedStore = active;
      active = undefined;
      closing.close();
    }
  },
};
