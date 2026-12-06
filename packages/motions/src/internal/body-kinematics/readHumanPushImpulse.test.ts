import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanPushImpulse } from "./readHumanPushImpulse";

test("refuses a window without positive duration before reading any push", () => {
  const context = {} as IAutoMovieMotionHumanActionContext;
  for (const end of [1, 0.5]) {
    const read = readHumanPushImpulse(context, { start: 1, end } as never);
    assert.equal(read.success, false);
    assert.deepEqual(read.success ? null : [read.kind, read.axis, read.value], ["parameter", "end", end]);
  }
});

test("refuses another performer's pushes unless they are passed explicitly", () => {
  const context = { subject: "a", performer: () => ({}) } as unknown as IAutoMovieMotionHumanActionContext;
  const read = readHumanPushImpulse(context, { start: 0, end: 1, subject: "b" } as never);
  assert.deepEqual(read.success ? null : [read.kind, read.axis], ["parameter", "pushes"]);
});
