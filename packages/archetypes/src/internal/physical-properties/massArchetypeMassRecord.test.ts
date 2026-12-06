import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { massArchetypeMassRecord } from "./massArchetypeMassRecord";

test("admits any positive total mass and refuses zero or less", (): void => {
  for (const mass of [Number.MIN_VALUE, 1, Number.MAX_VALUE]) assert.doesNotThrow(() => massArchetypeMassRecord(mass));
  for (const mass of [0, -0, -1]) assert.throws(() => massArchetypeMassRecord(mass), Error);
});
