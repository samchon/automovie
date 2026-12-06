import type { IAutoMovieMotionHumanSustainedForce } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareAt } from "./prepareAt";

const ZERO = { x: 0, y: 0, z: 0 };
const force = (value: IAutoMovieMotionHumanSustainedForce["force"]): IAutoMovieMotionHumanSustainedForce => ({
  kind: "sustained",
  subject: "a",
  at: { type: "region", region: "mouth" },
  start: 1,
  end: 2,
  force: value,
});

describe("prepareAt", () => {
  test("reads a constant inside its half-open span and zero outside it", () => {
    const at = prepareAt(force({ type: "constant", value: { x: 0, y: 5, z: 0 } }));
    assert.deepEqual(at(1), { x: 0, y: 5, z: 0 });
    assert.deepEqual(at(1.99), { x: 0, y: 5, z: 0 });
    assert.deepEqual(at(2), ZERO);
    assert.deepEqual(at(0.99), ZERO);
  });

  test("reads a rule at the film second inside the span", () => {
    const at = prepareAt(force({ type: "rule", read: (t: number) => ({ x: t, y: 0, z: -t }) }));
    assert.deepEqual(at(1.25), { x: 1.25, y: 0, z: -1.25 });
    assert.deepEqual(at(3), ZERO);
  });
});
