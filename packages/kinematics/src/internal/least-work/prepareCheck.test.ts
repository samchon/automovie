import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { prepareCheck } from "./prepareCheck";

test("who holds each body is read once for all looks, and not before anybody asks", (): void => {
  const rests = meetAt("rests", spanOf(atMoment("begin"), atMoment("end")), onBody("cart", "top"), onBody("crate", "under"));
  withTimed(createDrive([rests]), (timed) => {
    const read = vi.spyOn(AutoMovieKinematicsHolderReading, "read");
    try {
      const prepared = prepareCheck(timed);
      assert.equal(read.mock.calls.length, 0);
      const { holders } = prepared.graph();
      const held = prepared.holders();
      assert.equal(prepared.graph().holders, holders);
      assert.equal(prepared.holders(), held);
      assert.equal(read.mock.calls.length, 1);
      // The crate has the relation that holds it.
      assert.ok(held.success && held.value.some(({ body, relations }) => body === 1 && relations.length === 1));
    } finally {
      read.mockRestore();
    }
  });
});
