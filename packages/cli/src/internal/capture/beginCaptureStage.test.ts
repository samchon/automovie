import assert from "node:assert/strict";
import { test } from "node:test";

import type { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import { beginCaptureStage } from "./beginCaptureStage";

test("acknowledges the observed capture stage at the caller's completion point", () => {
  const events: AutoMovieCliCaptureHost.Activity[] = [];
  const complete: (() => void) | undefined = beginCaptureStage(
    (activity: AutoMovieCliCaptureHost.Activity): void => {
      events.push(activity);
    },
    "source-digest",
  );
  assert.ok(complete);
  assert.deepEqual(events, [{ type: "requested", stage: "source-digest" }]);
  complete();
  assert.equal(events.length, 2);
  const completed: AutoMovieCliCaptureHost.Activity | undefined = events[1];
  assert.ok(completed?.type === "acknowledged");
  assert.equal(completed.stage, "source-digest");
  assert.ok(completed.elapsedMilliseconds >= 0);
});

test("leaves an unobserved capture stage without a completion callback", () => {
  assert.equal(beginCaptureStage(undefined, "capture-run"), undefined);
});
