import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
