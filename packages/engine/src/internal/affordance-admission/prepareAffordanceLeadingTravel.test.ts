import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAffordanceLeadingTravel } from "./prepareAffordanceLeadingTravel";

describe("prepareAffordanceLeadingTravel", (): void => {
  test("divides by a ratio and refuses a zero ratio", (): void => {
    assert.equal(prepareAffordanceLeadingTravel({ type: "ratio", id: "l", ratio: -2 })(3), -1.5);
    assert.equal(prepareAffordanceLeadingTravel({ type: "ratio", id: "l", ratio: 0 })(0), null);
  });

  test("snaps a ratio request at a domain endpoint image to the bound", (): void => {
    // Dividing the endpoint image 0.1 * 3 by 0.1 need not give 3 exactly; the
    // endpoint returns the bound itself.
    const read = prepareAffordanceLeadingTravel({ type: "ratio", id: "l", ratio: 0.1 }, { minimum: 0, maximum: 3 });
    assert.equal(read(0.1 * 3), 3);
    assert.equal(read(0.4), null);
  });

  test("inverts an increasing and a decreasing table inside its outputs", (): void => {
    const up = prepareAffordanceLeadingTravel({
      type: "table",
      id: "l",
      table: [{ leader: 0, follower: 0 }, { leader: 1, follower: 2 }, { leader: 3, follower: 4 }],
    });
    assert.equal(up(1), 0.5);
    assert.equal(up(3), 2);
    assert.equal(up(2), 1);
    assert.equal(up(4), 3);
    assert.equal(up(-1), null);
    assert.equal(up(5), null);
    const down = prepareAffordanceLeadingTravel({
      type: "table",
      id: "l",
      table: [{ leader: 0, follower: 10 }, { leader: 2, follower: 0 }],
    });
    assert.equal(down(5), 1);
    assert.equal(down(11), null);
  });

  test("refuses a table that cannot invert", (): void => {
    const read = (table: { leader: number; follower: number }[]) => prepareAffordanceLeadingTravel({ type: "table", id: "l", table })(1);
    assert.equal(read([{ leader: 0, follower: 1 }]), null);
    assert.equal(read([{ leader: 0, follower: 1 }, { leader: 1, follower: 1 }]), null);
    assert.equal(read([{ leader: 0, follower: 0 }, { leader: 1, follower: 2 }, { leader: 2, follower: 1 }, { leader: 3, follower: 3 }]), null);
    assert.equal(read([{ leader: 1, follower: 0 }, { leader: 0, follower: 2 }]), null);
  });
});
