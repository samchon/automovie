import { afterAll, beforeAll } from "vitest";

import { humanTestSharedStore } from "./humanTestSharedStore";

// Own one bounded compiler shared store lease per test file and close it
// deterministically when the file finishes.
beforeAll((): void => {
  humanTestSharedStore.acquire();
});

afterAll((): void => {
  humanTestSharedStore.release();
});
