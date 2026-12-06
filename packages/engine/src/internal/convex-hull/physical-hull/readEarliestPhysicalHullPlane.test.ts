import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readEarliestPhysicalHullPlane } from "./readEarliestPhysicalHullPlane";
import { readSupportingPhysicalHullPlane } from "./readSupportingPhysicalHullPlane";

describe("readEarliestPhysicalHullPlane", () => {
  // The base face z = 0 holds O, X, Y and W.
  const points = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 1, y: 1, z: 0 },
  ];

  test("rereads a face from its first triple in index order", () => {
    const named = readSupportingPhysicalHullPlane(points, 1, 2, 4, 1e-9, 1e-9)!;
    const earliest = readEarliestPhysicalHullPlane(points, named, 1e-9, 1e-9);
    assert.deepEqual(earliest.triple, [0, 1, 2]);
    assert.deepEqual(earliest.member, named.member);
  });

  test("keeps a plane already read from that triple", () => {
    const first = readSupportingPhysicalHullPlane(points, 0, 1, 2, 1e-9, 1e-9)!;
    assert.equal(readEarliestPhysicalHullPlane(points, first, 1e-9, 1e-9), first);
  });
});
