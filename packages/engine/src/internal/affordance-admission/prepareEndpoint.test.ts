import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEndpoint } from "./prepareEndpoint";

describe("prepareEndpoint", (): void => {
  test("snaps an endpoint image to its bound and rejects requests beyond it", (): void => {
    // Leader domain [0, 2] maps to follower [0, 6] under 3x.
    const read = prepareEndpoint((leader) => 3 * leader, { minimum: 0, maximum: 2 }, 1);
    assert.equal(read(0), 0);
    assert.equal(read(6), 2);
    assert.equal(read(3), undefined);
    assert.equal(read(-1), null);
    assert.equal(read(7), null);
  });

  test("mirrors the bracket for a decreasing map and skips an open bound", (): void => {
    const read = prepareEndpoint((leader) => -leader, { minimum: null, maximum: 1 }, -1);
    assert.equal(read(-1), 1);
    assert.equal(read(-2), null);
    assert.equal(read(100), undefined);
  });

  test("refuses every request when a bound's image overflows", (): void => {
    const read = prepareEndpoint((leader) => leader * Number.MAX_VALUE, { minimum: 0, maximum: 2 }, 1);
    assert.equal(read(1), null);
  });
});
