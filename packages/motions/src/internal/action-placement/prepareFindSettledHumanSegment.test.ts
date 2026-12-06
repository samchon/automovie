import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFindSettledHumanSegment } from "./prepareFindSettledHumanSegment";

describe("prepareFindSettledHumanSegment", () => {
  const a = { entryTime: 0 };
  const b = { entryTime: 2 };
  const c = { entryTime: 2 };
  const d = { entryTime: 1 };
  const e = { entryTime: 4 };

  test("finds the segment whose entry the time has reached, inclusive of the entry", () => {
    const find = prepareFindSettledHumanSegment([a, d, e]);
    assert.equal(find(0), a);
    assert.equal(find(1), d);
    assert.equal(find(3.9), d);
    assert.equal(find(4), e);
    assert.equal(find(9), e);
  });

  test("finds none before the first entry or among no segments", () => {
    assert.equal(prepareFindSettledHumanSegment([a, d, e])(-1), undefined);
    assert.equal(prepareFindSettledHumanSegment([])(1), undefined);
  });

  test("drops every segment a later-listed one enters before or with", () => {
    const find = prepareFindSettledHumanSegment([a, b, c, d, e]);
    assert.equal(find(2.5), d);
    assert.equal(find(0.5), a);
  });
});
