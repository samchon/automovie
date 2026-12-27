import assert from "node:assert/strict";
import { test } from "vitest";

import { closeSession } from "../../../../test/src/benchmarks/motion/internal/closeSession.ts";

test("closing a failed request keeps both failures in order and closes exactly once", () => {
  const request = new Error("read");
  const close = new Error("close");
  for (const failure of [undefined, { cause: request }, { cause: undefined }])
    for (const broken of [false, true]) {
      let count = 0;
      const session = {
        close() {
          ++count;
          if (broken) throw close;
        },
      };
      const done = Symbol();
      let caught: unknown = done;
      try {
        closeSession(session, failure);
      } catch (error) {
        caught = error;
      }
      assert.equal(count, 1);
      if (failure && broken) {
        assert.ok(caught instanceof AggregateError);
        assert.equal(caught.cause, failure.cause);
        assert.deepEqual(caught.errors, [failure.cause, close]);
      } else assert.equal(caught, failure ? failure.cause : broken ? close : done);
    }
});
