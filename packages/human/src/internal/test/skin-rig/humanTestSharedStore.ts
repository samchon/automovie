import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

/** 512 MiB bounded SIEVE shared store for immutable test-fixture queries while leased. */
const CAPACITY: number = 512 * 1024 * 1024;
const VERSION: string = "human-test-shared-v1";

let active: IAutoMovieCompilerSharedStore | undefined;
let leases: number = 0;

/**
 * Ref-counted lifecycle owner for a bounded `@automovie/compiler` shared
 * invariant store used by unit tests.
 *
 * Pair `acquire()` in `beforeAll` (or `try`) with `release()` in `afterAll`
 * (or `finally`). The store closes deterministically when the last lease ends,
 * and `current()` returns `undefined` outside an active lease so no unowned
 * store is ever allocated or leaked.
 */
export const humanTestSharedStore: {
  acquire(): IAutoMovieCompilerSharedStore;
  release(): void;
  current(): IAutoMovieCompilerSharedStore | undefined;
} = {
  acquire(): IAutoMovieCompilerSharedStore {
    if (leases === 0) {
      active = AutoMovieCompiler.createSharedStore({
        capacity: CAPACITY,
        version: VERSION,
      });
    }
    ++leases;
    return active!;
  },
  release(): void {
    if (leases <= 0) return;
    --leases;
    if (leases === 0 && active !== undefined) {
      const closing: IAutoMovieCompilerSharedStore = active;
      active = undefined;
      closing.close();
    }
  },
  current(): IAutoMovieCompilerSharedStore | undefined {
    return active;
  },
};
