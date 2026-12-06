import type { IAutoMovieBuiltConnector } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { leastSection } from "./leastSection";

void test("takes the least width and the least clear height independently", (): void => {
  const connector = {
    sections: [
      { at: 0, width: 1, clearHeight: 3 },
      { at: 0.5, width: 3, clearHeight: 2 },
      { at: 1, width: 1, clearHeight: 4 },
    ],
  } as unknown as IAutoMovieBuiltConnector;
  assert.deepEqual(leastSection(connector, 0.25, 0.75), { width: 2, clearHeight: 2 });
  assert.deepEqual(leastSection(connector, 0, 0.25), { width: 1, clearHeight: 2.5 });
});
