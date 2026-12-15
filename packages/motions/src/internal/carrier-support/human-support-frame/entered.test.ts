import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SupportFrameFixture } from "../../test/motions/SupportFrameFixture";

import { entered } from "./entered";

const { standingOn } = SupportFrameFixture;

describe("entered", () => {
  test("takes the first bearing contact off the ground, skipping grips", () => {
    assert.deepEqual(
      entered({
        entry: {
          supports: [
            { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
            { part: "leftHand", kind: "grip", support: { kind: "prop", subject: "rail" } },
            standingOn("cart"),
            standingOn("deck"),
          ],
        },
      }),
      { kind: "prop", subject: "cart" },
    );
  });

  test("stands on the ground without such a contact and on the carrier's support under one", () => {
    assert.deepEqual(entered({ entry: { supports: [] } }), { kind: "ground" });
    assert.deepEqual(
      entered({ entry: { supports: [] }, carrier: { support: { kind: "prop", subject: "boat" } } }),
      { kind: "prop", subject: "boat" },
    );
  });
});
