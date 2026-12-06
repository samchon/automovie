import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IAdmission } from "./IAdmission";
import type { IHandover } from "./IHandover";
import { release } from "./release";

test("drops the previous take and empties the gathered results in place", () => {
  const handover: IHandover = { seating: { previous: [undefined], last: [undefined, undefined], ordinal: 2 } };
  const last: (IAdmission | undefined)[] = handover.seating!.last;
  release(handover);
  assert.equal(handover.seating!.previous, undefined);
  assert.equal(handover.seating!.last, last);
  assert.equal(last.length, 0);
  assert.equal(handover.seating!.ordinal, 2);
});

test("releases a handover without seating as it is", () => {
  const handover: IHandover = { seating: undefined };
  release(handover);
  assert.deepEqual(handover, { seating: undefined });
});
