import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requireUniqueEnvironmentIds } from "./requireUniqueEnvironmentIds";

const key = (record: { id: string }): string => record.id;

test("admits distinct nonblank ids", (): void => {
  assert.doesNotThrow(() => requireUniqueEnvironmentIds([{ id: "a" }, { id: "b" }], key, "spaces"));
  assert.doesNotThrow(() => requireUniqueEnvironmentIds([], key, "spaces"));
});

test("refuses a repeated id under the labelled input path", (): void => {
  assert.throws(
    () => requireUniqueEnvironmentIds([{ id: "a" }, { id: "b" }, { id: "a" }], key, "spaces"),
    /^Error: \$input\.spaces: invalid or duplicate id "a"$/,
  );
});

test("refuses a blank id", (): void => {
  assert.throws(() => requireUniqueEnvironmentIds([{ id: "  " }], key, "models"), /^Error: \$input\.models: invalid or duplicate id " {2}"$/);
});
