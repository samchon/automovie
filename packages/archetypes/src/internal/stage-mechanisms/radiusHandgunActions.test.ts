import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { radiusHandgunActions } from "./radiusHandgunActions";

test("runs the sight line one 40 mm cylinder longer than the barrel", (): void => {
  for (const barrel of [0.1, 0.14, 0.19]) {
    const radius: number = radiusHandgunActions({ barrel });
    assert.ok(Math.abs(radius - barrel - 0.04) <= 1e-15, `${barrel}`);
  }
});

test("moves the radius with the barrel alone", (): void => {
  const short: number = radiusHandgunActions({ barrel: 0.1, length: 0.25, height: 0.13 });
  const long: number = radiusHandgunActions({ barrel: 0.15, length: 0.3, height: 0.14 });
  assert.ok(Math.abs(long - short - 0.05) <= 1e-15);
  assert.equal(radiusHandgunActions({ barrel: 0.12, length: 0.2 }), radiusHandgunActions({ barrel: 0.12, length: 0.4 }));
});
