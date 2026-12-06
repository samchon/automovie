import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanAuditLattice } from "./prepareHumanAuditLattice";

describe("prepareHumanAuditLattice", () => {
  test("appends the end after the last tick when the ticks miss it", () => {
    // 1, 1.25, 1.5 and 1.75 are the ticks; 1.9 is the end.
    const lattice = prepareHumanAuditLattice(1, 1.9, 4);
    assert.equal(lattice.length, 5);
    assert.equal(lattice.at(0), 1);
    assert.equal(lattice.at(2), 1.5);
    assert.equal(lattice.at(4), 1.9);
  });

  test("reads the end exactly when it lands on a tick", () => {
    const lattice = prepareHumanAuditLattice(0, 1, 4);
    assert.equal(lattice.length, 5);
    assert.equal(lattice.at(4), 1);
  });

  test("indexes a span of no length as its one instant", () => {
    const lattice = prepareHumanAuditLattice(3, 3, 24);
    assert.equal(lattice.length, 1);
    assert.equal(lattice.at(0), 3);
  });

  test("indexes a grid of a trillion instants without visiting it", () => {
    // Listing the grid would not finish; indexing it is closed-form.
    const lattice = prepareHumanAuditLattice(0, 1e6, 1e6);
    assert.equal(lattice.length, 1e12 + 1);
    assert.equal(lattice.at(5e11), 5e5);
    assert.equal(lattice.at(1e12), 1e6);
  });

  test("refuses a rate that is not positive and a reversed span", () => {
    assert.throws(() => prepareHumanAuditLattice(0, 1, 0));
    assert.throws(() => prepareHumanAuditLattice(0, 1, -1));
    assert.throws(() => prepareHumanAuditLattice(1, 0, 24));
  });
});
