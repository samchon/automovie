import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitWindowPassageSearch } from "./admitWindowPassageSearch";

test("admits a forward window with a positive step", (): void => {
  assert.doesNotThrow(() => admitWindowPassageSearch("cart", 0, 2, 1 / 24));
});

test("refuses a window that stands still or runs back, with the seconds after its start", (): void => {
  for (const to of [1, 0.5])
    assert.throws(() => admitWindowPassageSearch("cart", 1, to, 0.1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "cart",
      axis: "to",
      value: to,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "s" },
    });
});

test("refuses a step that does not advance", (): void => {
  for (const step of [0, -0.1])
    assert.throws(() => admitWindowPassageSearch("cart", 0, 1, step), {
      axis: "step",
      value: step,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
    });
});
