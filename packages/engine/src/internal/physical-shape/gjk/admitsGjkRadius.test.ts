import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitsGjkRadius } from "./admitsGjkRadius";

describe("admitsGjkRadius", () => {
  it("admits a nonnegative radius and refuses the least negative one", () => {
    for (const radius of [0, -0, Number.MIN_VALUE, 0.25, Infinity]) assert.equal(admitsGjkRadius(radius), true);
    for (const radius of [-Number.MIN_VALUE, -1, -Infinity]) assert.equal(admitsGjkRadius(radius), false);
  });
});
