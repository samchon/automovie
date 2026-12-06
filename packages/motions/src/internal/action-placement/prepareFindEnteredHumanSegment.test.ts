import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFindEnteredHumanSegment } from "./prepareFindEnteredHumanSegment";

describe("prepareFindEnteredHumanSegment", () => {
  const a = { entryTime: 0 };
  const b = { entryTime: 1 };
  const c = { entryTime: 3 };

  test("finds the last segment entered by the time, inclusive of its entry", () => {
    const find = prepareFindEnteredHumanSegment([a, b, c]);
    assert.equal(find(0), a);
    assert.equal(find(2), b);
    assert.equal(find(3), c);
    assert.equal(find(10), c);
  });

  test("finds none before the first entry or among no segments", () => {
    assert.equal(prepareFindEnteredHumanSegment([a, b, c])(-0.1), undefined);
    assert.equal(prepareFindEnteredHumanSegment([])(5), undefined);
  });

  test("prefers the later-listed segment over an earlier one that entered later", () => {
    const late = { entryTime: 5 };
    const back = { entryTime: 2 };
    assert.equal(prepareFindEnteredHumanSegment([a, late, back])(6), back);
  });
});
