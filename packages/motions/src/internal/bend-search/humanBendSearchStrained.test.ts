import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import { humanBendSearchStrained } from "./humanBendSearchStrained";

const candidate = (least?: number) =>
  ({ overshoot: 1, floor: 2, positive: true, strain: 7, ...(least === undefined ? {} : { least }) }) as unknown as IHumanBendSearchCandidate;

test("scores by the strain without a lower bound", () => {
  const score = humanBendSearchStrained(candidate());
  assert.equal(score.deviation, 7);
  assert.equal(score.exact, undefined);
});

test("scores by the bound and defers the exact strain", () => {
  const score = humanBendSearchStrained(candidate(5));
  assert.equal(score.deviation, 5);
  assert.equal(score.exact?.(), 7);
});

test("reads the overshoot live from the candidate", () => {
  const live = candidate();
  const score = humanBendSearchStrained(live);
  (live as { overshoot: number }).overshoot = 3;
  assert.equal(score.overshoot, 3);
});
