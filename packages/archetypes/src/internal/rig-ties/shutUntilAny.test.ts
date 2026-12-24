import assert from "node:assert/strict";
import { test } from "vitest";

import { releaseChannel } from "./releaseChannel";
import { shutUntilAny } from "./shutUntilAny";

test("holds a shut door until either release has gone past its last holding value", (): void => {
  const channel = releaseChannel("handle");
  assert.equal(channel.rest, 0);
  const tie = shutUntilAny("door", [{ by: channel.id }, { by: "latch", freed: 0.01 }]);
  // Every condition has to be met for a tie to bind, so any one release lifts it.
  assert.deepEqual("while" in tie ? tie.while : undefined, [
    { coordinate: { of: "door" }, range: { least: 0, most: 0 } },
    { coordinate: { of: "handle" }, range: { least: 0, most: 0 } },
    { coordinate: { of: "latch" }, range: { least: 0, most: 0.01 } },
  ]);
});
