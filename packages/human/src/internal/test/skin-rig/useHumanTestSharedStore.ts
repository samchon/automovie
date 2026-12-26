import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";
import { afterAll, beforeAll } from "vitest";

import { humanTestSharedStore } from "./humanTestSharedStore";

/**
 * Own one ref-counted {@link humanTestSharedStore} lease for the enclosing
 * Vitest suite (`beforeAll` through `afterAll`) in the same bundled test graph.
 *
 * Registers `beforeAll` and one `afterAll` inside the calling test module so
 * Vitest's bundled test chunks share the same `humanTestSharedStore` instance
 * and always release the lease in `finally` even if optional suite `teardown`
 * throws.
 */
export function useHumanTestSharedStore(teardown?: () => void): {
  readonly store: () => IAutoMovieCompilerSharedStore;
} {
  let acquired: IAutoMovieCompilerSharedStore | undefined;

  beforeAll((): void => {
    acquired = humanTestSharedStore.acquire();
  });

  afterAll((): void => {
    try {
      teardown?.();
    } finally {
      if (acquired !== undefined) {
        acquired = undefined;
        humanTestSharedStore.release();
      }
    }
  });

  return {
    store: (): IAutoMovieCompilerSharedStore => {
      if (acquired === undefined)
        throw new Error(
          "useHumanTestSharedStore() is only active between beforeAll and afterAll",
        );
      return acquired;
    },
  };
}
