import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHandover } from "../stationary-seat-admission/IHandover";
import { results } from "./results";

test("reads the results the seating gathered", () => {
  const handover: IHandover = { seating: { previous: undefined, last: [undefined], ordinal: 1 } };
  assert.equal(results(handover), handover.seating!.last);
});

test("reads none without seating", () => {
  assert.equal(results({ seating: undefined }), undefined);
});
