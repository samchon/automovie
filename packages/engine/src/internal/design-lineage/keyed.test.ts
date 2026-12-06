import type { IAutoMovieDesignChange } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { keyed } from "./keyed";

void test("keys each change by its subject and aspect record, the later change winning", (): void => {
  const first = { subject: "wall", aspect: "finish" } as IAutoMovieDesignChange;
  const second = { subject: "wall", aspect: "material" } as IAutoMovieDesignChange;
  const again = { subject: "wall", aspect: "finish" } as IAutoMovieDesignChange;
  const map = keyed([first, second, again]);
  assert.deepEqual([...map.keys()], ["4:wall|6:finish", "4:wall|8:material"]);
  assert.strictEqual(map.get("4:wall|6:finish"), again);
});
