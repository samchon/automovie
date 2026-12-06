import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { palmExtent } from "./palmExtent";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("palmExtent", () => {
  test("returns a non-negative symmetric extent for left and right hands and zero without hand colliders", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const left: number = palmExtent(body, "left");
    const right: number = palmExtent(body, "right");
    assert.ok(left >= 0 && left < 0.05);
    assert.ok(nclose(left, right, 1e-6));

    const bare: IAutoMovieMotionHumanBody = {
      ...body,
      colliders: {
        ...body.colliders,
        segments: body.colliders.segments.filter(
          (segment): boolean =>
            segment.bone !== "leftHand" && segment.bone !== "rightHand",
        ),
      },
    };
    assert.equal(palmExtent(bare, "left"), 0);
    assert.equal(palmExtent(bare, "right"), 0);
  });
});
