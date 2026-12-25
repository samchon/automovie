import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

/** 512 MiB bounded SIEVE shared store for immutable test-fixture queries within one Vitest worker. */
const CAPACITY: number = 512 * 1024 * 1024;
const VERSION: string = "human-test-shared-v1";

let active: IAutoMovieCompilerSharedStore | undefined;
let registeredExit: boolean = false;

function close(): void {
  if (active === undefined) return;
  const current: IAutoMovieCompilerSharedStore = active;
  active = undefined;
  current.close();
}

/**
 * Worker-scoped owner for the `@automovie/compiler` bounded shared invariant store
 * used by immutable full-human unit test fixtures. Releases all retained entries on
 * explicit `close()` or worker process exit.
 */
export const humanTestSharedStore: {
  store(): IAutoMovieCompilerSharedStore;
  close(): void;
} = {
  store(): IAutoMovieCompilerSharedStore {
    if (active === undefined) {
      active = AutoMovieCompiler.createSharedStore({
        capacity: CAPACITY,
        version: VERSION,
      });
      if (!registeredExit) {
        registeredExit = true;
        process.once("beforeExit", close);
      }
    }
    return active;
  },
  close,
};
