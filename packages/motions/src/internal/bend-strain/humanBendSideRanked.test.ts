import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBendSearchCandidate } from "../bend-search/IHumanBendSearchCandidate";
import { HUMAN_BEND_SIDE_SIDE } from "./HUMAN_BEND_SIDE_SIDE";
import { humanBendSideRanked } from "./humanBendSideRanked";

function candidate(reads: { overshoot: number }): IHumanBendSearchCandidate {
  const positive = (): boolean => true;
  return {
    elbow: { x: 0, y: 0, z: 0 },
    angles: { flexion: 0, abduction: 0, twist: 0 },
    forearm: { x: 0, y: 0, z: 0, w: 1 },
    get overshoot(): number {
      ++reads.overshoot;
      return 0.25;
    },
    floor: 0.5,
    positive,
    strain: 2,
  };
}

test("ranks a candidate within the side band by strain plus side, reading its overshoot only on demand", (): void => {
  const reads = { overshoot: 0 };
  const own: IHumanBendSearchCandidate = candidate(reads);
  const score = humanBendSideRanked(HUMAN_BEND_SIDE_SIDE / 2, own);
  assert.equal(reads.overshoot, 0);
  assert.equal(score.deviation, 2 + HUMAN_BEND_SIDE_SIDE / 2);
  assert.equal(score.floor, 0.5);
  assert.equal(score.positive, own.positive);
  assert.equal(score.overshoot, 0.25);
  assert.equal(reads.overshoot, 1);
});

test("keeps the band's edge inside and pushes a candidate past it behind every banded one", (): void => {
  const reads = { overshoot: 0 };
  assert.equal(humanBendSideRanked(HUMAN_BEND_SIDE_SIDE, candidate(reads)).deviation, 2 + HUMAN_BEND_SIDE_SIDE);
  const outside = humanBendSideRanked(0.5, candidate(reads));
  assert.deepEqual(outside, { overshoot: 1.5e9, deviation: 0 });
  assert.equal(reads.overshoot, 0);
});
