import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFootCommandFrame } from "./prepareFootCommandFrame";

describe("prepareFootCommandFrame", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("frames a foot that stands on the ground in no carrier at all", () => {
    for (const side of ["left", "right"] as const)
      for (const command of ["bounce", "slide"] as const) {
        const frame = prepareFootCommandFrame(context, side, command, 0);
        assert.equal(frame.support.kind, "ground");
        assert.equal("input" in frame, false);
        assert.equal("at" in frame, false);
      }
  });
});
