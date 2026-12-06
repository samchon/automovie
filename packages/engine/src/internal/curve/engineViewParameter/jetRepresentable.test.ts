import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { jetRepresentable } from "./jetRepresentable";

describe("jetRepresentable", () => {
  test("holds without a map, at a singular endpoint and at ordinary stations", () => {
    assert.equal(jetRepresentable(undefined, 0), true);
    assert.equal(jetRepresentable({ type: "root", pole: 0, end: "bottom" }, 0), true);
    assert.equal(jetRepresentable({ type: "root", pole: 0, end: "bottom" }, 1), true);
    assert.equal(jetRepresentable({ type: "angle", bottom: 0, top: 1 }, 0.5), true);
    assert.equal(jetRepresentable({ type: "angle", bottom: 0, top: 1 }, 1), true);
  });

  test("fails where the root power underflows below 1 / MAX_VALUE", () => {
    // d = MIN_VALUE: 4 d^1.5 underflows to zero, so 1 / it overflows.
    assert.equal(
      jetRepresentable({ type: "root", pole: 0, end: "bottom" }, Number.MIN_VALUE),
      false,
    );
    assert.equal(
      jetRepresentable({ type: "angle", bottom: 0, top: 1 }, Number.MIN_VALUE),
      false,
    );
  });
});
