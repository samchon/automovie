import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { edgePassageSearch } from "./edgePassageSearch";

test("closes on the refused edge from its refused side in forty halvings", (): void => {
  const readings: number[] = [];
  const below = (seconds: number): boolean => {
    readings.push(seconds);
    return seconds >= 0.3;
  };
  const edge: number = edgePassageSearch(below, 0, 1);
  assert.equal(readings.length, 40);
  assert.ok(edge >= 0.3 && edge - 0.3 <= 2 ** -40, `${edge}`);
});

test("searches a bracket given high to low as well", (): void => {
  const edge: number = edgePassageSearch((seconds) => seconds <= 0.7, 1, 0);
  assert.ok(edge <= 0.7 && 0.7 - edge <= 2 ** -40, `${edge}`);
});
