import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanFootRotation } from "./HumanFootRotation";
import { humanFootHeadingPitch } from "./humanFootHeadingPitch";

test("reads back the heading and the pitch a foot was turned to", () => {
  for (const [heading, pitch] of [
    [30, 20],
    [-120, -35],
    [30, 120],
  ] as const) {
    const read = humanFootHeadingPitch(HumanFootRotation(heading, pitch));
    assert.ok(nclose(read.heading, heading, 1e-7) && nclose(read.pitch, pitch, 1e-7), `${heading}, ${pitch}`);
  }
});
