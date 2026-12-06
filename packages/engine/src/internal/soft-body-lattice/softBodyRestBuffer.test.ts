import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyRestBuffer } from "./softBodyRestBuffer";

const domain = {
  id: "curtain",
  rest: [0, 0, 0, 1, 0, 0, 2, 0, 0],
  anchors: [
    { id: "left", particle: 0, position: { x: -1, y: 3, z: 0 } },
    { id: "right", particle: 2, position: null },
  ],
  states: [
    {
      id: "open",
      anchors: [
        { anchor: "right", position: { x: 5, y: 5, z: 5 } },
        { anchor: "right", position: { x: 6, y: 6, z: 6 } },
      ],
    },
  ],
};

test("applies static anchor targets and keeps a targetless anchor at rest", () => {
  const buffer: Float64Array = softBodyRestBuffer(domain, null);
  assert.deepEqual(Array.from(buffer), [-1, 3, 0, 1, 0, 0, 2, 0, 0]);
});

test("applies a named state's last target for each anchor", () => {
  assert.deepEqual(
    Array.from(softBodyRestBuffer(domain, "open")),
    [-1, 3, 0, 1, 0, 0, 6, 6, 6],
  );
});

test("allocates a fresh buffer and leaves the authored rest unchanged", () => {
  const first: Float64Array = softBodyRestBuffer(domain, null);
  first[3] = 9;
  assert.equal(softBodyRestBuffer(domain, null)[3], 1);
  assert.deepEqual(domain.rest, [0, 0, 0, 1, 0, 0, 2, 0, 0]);
});

test("refuses a state the domain does not declare", () => {
  assert.throws(() => softBodyRestBuffer(domain, "drawn"), {
    message: 'soft body "curtain" does not declare a named state "drawn"',
  });
});
