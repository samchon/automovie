import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHit } from "./IHit";
import { earlier } from "./earlier";

function hit(time: number): IHit {
  return { time, nx: 1, nz: 0, ux: 0, uz: 1 };
}

describe("earlier", () => {
  test("keeps the sooner contact and ignores a missing one", () => {
    const soon = hit(1);
    const late = hit(2);
    assert.equal(earlier(late, soon), soon);
    assert.equal(earlier(soon, late), soon);
    assert.equal(earlier(null, late), late);
    assert.equal(earlier(soon, null), soon);
    assert.equal(earlier(null, null), null);
  });

  test("keeps the first of two contacts at the same time", () => {
    const first = hit(1);
    assert.equal(earlier(first, hit(1)), first);
  });
});
