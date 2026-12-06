import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSlerpChannelValues } from "./prepareSlerpChannelValues";

const S = Math.SQRT1_2;

describe("prepareSlerpChannelValues", () => {
  test("reads XYZW channels along the arc between the two keys", () => {
    // Identity to a half turn about +Y; halfway is a quarter turn.
    const read = prepareSlerpChannelValues([0, 0, 0, 1], [0, 1, 0, 0]);
    const half = read(0.5);
    assert.equal(half.length, 4);
    for (const [index, want] of [0, S, 0, S].entries()) assert.ok(nclose(half[index]!, want, 1e-15), `${half}`);
    assert.deepEqual(read(0), [0, 0, 0, 1]);
  });

  test("takes the shorter arc when the keys lie in opposite hemispheres", () => {
    // [0, 0, 0, -1] is the identity too, so the path never leaves it.
    const read = prepareSlerpChannelValues([0, 0, 0, 1], [0, 0, 0, -1]);
    const half = read(0.5);
    assert.ok(nclose(Math.abs(half[3]!), 1, 1e-15), `${half}`);
  });
});
