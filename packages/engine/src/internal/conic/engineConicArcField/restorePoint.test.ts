import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { restorePoint } from "./restorePoint";

test("restores the point a·left/D·gauge, b·right/D·gauge", (): void => {
  assert.deepEqual(
    restorePoint(NUMBER, { a: 1, b: 0.5, gauge: 4, left: 0.75, right: 0.75, denominator: 1 }),
    [3, 1.5],
  );
  assert.deepEqual(
    restorePoint(NUMBER, { a: 0.5, b: 1, gauge: 2, left: 1, right: 3, denominator: 4 }),
    [0.25, 1.5],
  );
});
