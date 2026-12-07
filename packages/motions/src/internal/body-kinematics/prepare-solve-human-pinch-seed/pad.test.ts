import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { pad } from "./pad";

describe("pad", async () => {
  const body = await humanFixtureBody("m-average");

  test("reads the thumb and index pads of each hand by side", () => {
    const { regions } = body.surfaces;
    assert.equal(pad(body, "left", "thumb"), regions.thumbPadLeft);
    assert.equal(pad(body, "right", "thumb"), regions.thumbPadRight);
    assert.equal(pad(body, "left", "index"), regions.indexPadLeft);
    assert.equal(pad(body, "right", "index"), regions.indexPadRight);
  });

  test("reads mirrored pads on opposite sides of the body", () => {
    assert.notEqual(
      pad(body, "left", "index"),
      pad(body, "right", "index"),
    );
  });
});
