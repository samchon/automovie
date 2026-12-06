import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AD } from "../engineConicFieldJet/AD";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { norm } from "./norm";

test("reads the Euclidean norm without overflow at extreme scales", (): void => {
  assert.equal(norm(NUMBER, 3, 4), 5);
  assert.equal(norm(NUMBER, -3, 4), 5);
  // The unscaled square 2e600 overflows; the frozen gauge keeps sqrt(2) * 1e300.
  assert.ok(Math.abs(norm(NUMBER, 1e300, 1e300) / 1e300 - Math.SQRT2) < 1e-15);
  assert.ok(Math.abs(norm(NUMBER, 3e-300, 4e-300) / 1e-300 - 5) < 1e-14);
});

test("differentiates the norm as the unit direction", (): void => {
  const value = norm(AD, [3, 1, 0, 0, 0, 0], [4, 0, 1, 0, 0, 0]);
  // d|v|/dx = x/|v|, d|v|/dy = y/|v|, and the Hessian is (I - u u^T) / |v|.
  const expected: number[] = [5, 3 / 5, 4 / 5, 16 / 125, -12 / 125, 9 / 125];
  value.forEach((entry: number, i: number): void => assert.ok(Math.abs(entry - expected[i]!) < 1e-15, `${i}`));
});
