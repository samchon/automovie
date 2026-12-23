import assert from "node:assert/strict";
import { test } from "vitest";

import { requestDoctorTimes } from "./requestDoctorTimes";

test("joins named seconds and an interval in rising order", (): void => {
  assert.equal(requestDoctorTimes(new Map(), 2), null);
  assert.deepEqual(
    requestDoctorTimes(
      new Map([
        ["time", ["1.25", "1"]],
        ["every", ["0.5"]],
      ]),
      2,
    ),
    { seconds: [0, 0.5, 1, 1.25, 1.5, 2], omitted: 0 },
  );
});

test("refuses a second after the end and an interval of nothing", (): void => {
  assert.throws(
    () => requestDoctorTimes(new Map([["time", ["2.5"]]]), 2),
    /--time 2\.5 is after the end of the scene at 2 s/u,
  );
  for (const text of ["0", "-1", "1e3", "soon"])
    assert.throws(
      () => requestDoctorTimes(new Map([["every", [text]]]), 2),
      /must be a number above 0/u,
    );
});
