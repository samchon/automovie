import type { IAutoMovieBuiltConnector } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { greatestWidth } from "./greatestWidth";

void test("takes the widest section over the interval, a station between included", (): void => {
  const connector = {
    sections: [
      { at: 0, width: 1, clearHeight: 2 },
      { at: 0.5, width: 3, clearHeight: 2 },
      { at: 1, width: 1, clearHeight: 2 },
    ],
  } as unknown as IAutoMovieBuiltConnector;
  assert.equal(greatestWidth(connector, 0.25, 0.75), 3);
  assert.equal(greatestWidth(connector, 0.5, 1), 3);
  assert.equal(greatestWidth(connector, 0.75, 1), 2);
});
