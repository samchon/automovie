import type { IAutoMovieQuantityFinding } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { QUANTITY_CELL_UNION_APPROXIMATION } from "./QUANTITY_CELL_UNION_APPROXIMATION";
import { quantityFinding } from "./quantityFinding";

void test("orders owners by value descending, then by id, and bounds the contributors", (): void => {
  const finding: IAutoMovieQuantityFinding = quantityFinding(
    "opening-area",
    new Map([
      ["b", 1],
      ["a", 1],
      ["c", 3],
    ]),
    2,
  );
  assert.deepEqual(finding, {
    subject: "opening-area",
    unit: "m2",
    total: 5,
    owners: 3,
    basis: "exact",
    approximation: null,
    contributors: [
      { owner: "c", value: 3 },
      { owner: "a", value: 1 },
    ],
    omittedOwners: 1,
    omittedValue: 1,
  });
});

void test("labels the space volume approximate", (): void => {
  const finding: IAutoMovieQuantityFinding = quantityFinding("space-volume", new Map([["hall", 180]]), 10);
  assert.equal(finding.basis, "approximate");
  assert.equal(finding.approximation, QUANTITY_CELL_UNION_APPROXIMATION);
  assert.equal(finding.unit, "m3");
  assert.equal(finding.omittedOwners, 0);
  assert.equal(finding.omittedValue, 0);
});

void test("reports an empty tally as a zero total", (): void => {
  const finding: IAutoMovieQuantityFinding = quantityFinding("element-count", new Map(), 1);
  assert.equal(finding.total, 0);
  assert.deepEqual(finding.contributors, []);
});
