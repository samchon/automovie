import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IExchange } from "./IExchange";
import type { Results } from "./Results";
import { handover } from "./handover";

test("hands over no seating without a previous take", () => {
  assert.deepEqual(handover(undefined), { seating: undefined });
});

test("opens an exchange on the previous take's results from the start", () => {
  const previous: Results = [undefined, undefined];
  const exchange: IExchange | undefined = handover(previous).seating;
  assert.ok(exchange !== undefined);
  assert.equal(exchange.previous, previous);
  assert.deepEqual(exchange.last, []);
  assert.equal(exchange.ordinal, 0);
  // Each handover gathers into its own list.
  assert.notEqual(handover(previous).seating!.last, exchange.last);
});
