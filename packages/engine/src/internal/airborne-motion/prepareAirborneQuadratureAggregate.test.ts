import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAirborneQuadratureAggregate } from "./prepareAirborneQuadratureAggregate";

interface ITestPanel {
  readonly start: number;
  readonly value: readonly number[];
  readonly error: readonly number[];
}

const panel = (start: number, value: number[], error: number[]): ITestPanel => ({
  start,
  value,
  error,
});

describe("prepareAirborneQuadratureAggregate", (): void => {
  test("replaces panels immutably, tracks compensated value sums, and picks the true worst leaf under live weights", (): void => {
    const aggregate = prepareAirborneQuadratureAggregate(
      panel(0, [4, 10], [-2, 1]),
      (err) => err.map(Math.abs),
    );
    assert.deepEqual(aggregate.read(aggregate.root).value, [4, 10]);

    const split = aggregate.replace(
      aggregate.root,
      aggregate.prepareWeighed(aggregate.root, [1, 1]).worst(),
      panel(0, [1.5, 4], [0.1, 0.9]),
      panel(0.5, [2.5, 6], [0.8, 0.2]),
    );

    assert.deepEqual(aggregate.read(split).value, [4, 10]);

    // Under weights [10, 1], right panel (score 8.2) beats left panel (score 1.9);
    // under weights [1, 10], left panel (score 9.1) beats right panel (score 2.8)!
    assert.equal(aggregate.prepareWeighed(split, [10, 1]).worst().leaf.start, 0.5);
    assert.equal(aggregate.prepareWeighed(split, [1, 10]).worst().leaf.start, 0);

    // Equal priority ties break toward the earlier panel start.
    const tied = aggregate.replace(
      aggregate.root,
      aggregate.prepareWeighed(aggregate.root, [1, 1]).worst(),
      panel(0, [1, 1], [0.5, 0.5]),
      panel(0.5, [1, 1], [0.5, 0.5]),
    );
    assert.equal(aggregate.prepareWeighed(tied, [1, 1]).worst().leaf.start, 0);
  });

  test("refuses mismatched weights, negative roundoff, and stale panel replacements", (): void => {
    const aggregate = prepareAirborneQuadratureAggregate(panel(0, [1], [0.2]), (err) => err);
    assert.throws(
      (): unknown => aggregate.prepareWeighed(aggregate.root, [1, 2]),
      /matching nonnegative weights/,
    );
    assert.throws(
      (): unknown => aggregate.prepareWeighed(aggregate.root, [1]).estimate(-0.1),
      /roundoff measure must be nonnegative/,
    );
    const stalePlace = aggregate.prepareWeighed(aggregate.root, [1]).worst();
    const nextRoot = aggregate.replace(
      aggregate.root,
      stalePlace,
      panel(0, [0.5], [0.1]),
      panel(0.5, [0.5], [0.1]),
    );
    assert.throws(
      (): unknown =>
        aggregate.replace(nextRoot, stalePlace, panel(0, [0.25], [0.05]), panel(0.25, [0.25], [0.05])),
      /Only a live quadrature panel/,
    );
  });
});
