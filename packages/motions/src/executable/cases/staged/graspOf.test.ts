import assert from "node:assert/strict";
import { test } from "vitest";

import { grip } from "../../../internal/handling/grip";
import { graspOf } from "./graspOf";

test.each(["left", "right"] as const)("the %s hand searches for contact outside the fitted bar sizes", (side): void => {
  for (const [radius, name] of [[0.005, "gripped"], [0.01, "gripped"], [0.0125, "grippedThick"], [0.015, "grippedThick"], [0.02, "grippedWide"]] as const) {
    const close = graspOf({ on: "bar", side, radius });
    assert.deepEqual(close.stands, grip.shape({ body: "a", side }, name));
    assert.deepEqual(close.members, []);
    const index = close.stands?.filter(({ coordinate }) => coordinate.of.startsWith(side + "Index"));
    assert.deepEqual(index?.map(({ value }) => value), radius <= 0.01 ? [62, 90, 50] : radius <= 0.015 ? [45, 79, 29] : [39, 65, 20]);
  }
  const contact = graspOf({ on: "bar", side });
  assert.equal(contact.members.length, 10);
  for (const radius of [0.0049, 0.0201, 0.022, 0.0254])
    assert.deepEqual(graspOf({ on: "bar", side, radius }), contact);
});
