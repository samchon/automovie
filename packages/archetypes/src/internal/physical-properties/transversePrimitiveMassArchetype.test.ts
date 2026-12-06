import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { transversePrimitiveMassArchetype } from "./transversePrimitiveMassArchetype";

test("gives a box's central moment per unit mass across two edges, (a² + b²) / 12", (): void => {
  assert.equal(transversePrimitiveMassArchetype(3, 4), 25 / 12);
  assert.equal(transversePrimitiveMassArchetype(4, 3), 25 / 12);
});

test("rescues edges whose squares overflow but whose moment does not", (): void => {
  // 1.5e154² = 2.25e308 exceeds the largest double; a twelfth of each square, 1.875e307, does not.
  const moment: number = transversePrimitiveMassArchetype(1.5e154, 1.5e154);
  assert.ok(Math.abs(moment / 3.75e307 - 1) <= 1e-12, `${moment}`);
});
