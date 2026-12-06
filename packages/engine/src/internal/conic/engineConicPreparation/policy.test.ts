import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import type { Own } from "./Own";
import { policy } from "./policy";

const own = (a: number, b: number, r: number): number => a / (2 * (r / (1 - r)) ** 2 * b * b);

test("records both neighbouring curvatures per guide and returns the smaller", (): void => {
  const extents: number[] = [3, 2, 4, 1];
  const shoulders: number[] = [0.2, 0.4, 0.6, 0.3];
  const record: Own<number> = { before: [], after: [] };
  const shared = policy(NUMBER, extents, shoulders, record);
  assert.equal(record.before.length, 4);
  assert.equal(record.after.length, 4);
  for (let g: number = 0; g < 4; g++) {
    const before: number = own(extents[g]!, extents[(g + 3) % 4]!, shoulders[(g + 3) % 4]!);
    const after: number = own(extents[g]!, extents[(g + 1) % 4]!, shoulders[g]!);
    assert.ok(Math.abs(record.before[g]! / before - 1) < 1e-14 && Math.abs(record.after[g]! / after - 1) < 1e-14, `${g}`);
    assert.equal(shared[g], Math.min(record.before[g]!, record.after[g]!));
  }
});

test("records nothing without an own target", (): void => {
  const shared = policy(NUMBER, [1, 1, 1, 1], [0.5, 0.5, 0.5, 0.5], null);
  // w = 1 on a unit square: a / (2 b^2) = 1/2.
  assert.deepEqual(shared, [0.5, 0.5, 0.5, 0.5]);
});
