import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IContactFound } from "./IContactFound";
import type { IContactStriking } from "./IContactStriking";
import { earlierContactFound } from "./earlierContactFound";

describe("earlierContactFound", () => {
  const striking = (id: string): IContactStriking => ({ weapon: { id } }) as unknown as IContactStriking;
  const found = (id: string, time: number): IContactFound => ({ striking: striking(id), against: 0, time });

  test("takes the first hit", () => {
    const sword = striking("sword");
    assert.deepEqual(earlierContactFound(undefined, sword, { against: 1, time: 0.5 }), { striking: sword, against: 1, time: 0.5 });
  });

  test("takes an earlier hit and keeps an earlier best", () => {
    const best = found("sword", 0.5);
    const axe = striking("axe");
    assert.equal(earlierContactFound(best, axe, { against: 2, time: 0.7 }), best);
    assert.deepEqual(earlierContactFound(best, axe, { against: 2, time: 0.3 }), { striking: axe, against: 2, time: 0.3 });
  });

  test("breaks a time tie by the weapon id", () => {
    const best = found("sword", 0.5);
    assert.equal(earlierContactFound(best, striking("whip"), { against: 2, time: 0.5 })!.striking.weapon.id, "sword");
    assert.equal(earlierContactFound(best, striking("axe"), { against: 2, time: 0.5 })!.striking.weapon.id, "axe");
  });

  test("keeps the best without a hit", () => {
    const best = found("sword", 0.5);
    assert.equal(earlierContactFound(best, striking("axe"), undefined), best);
  });
});
