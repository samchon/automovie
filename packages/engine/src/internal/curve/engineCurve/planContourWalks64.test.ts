import type { AutoMovieVector3Tuple, IAutoMoviePlanContourWalks64Ring } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { planContourWalks64 } from "./planContourWalks64";

const a: AutoMovieVector3Tuple[] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
];
const b: AutoMovieVector3Tuple[] = [
  [5, 0, 0],
  [6, 0, 0],
  [6, 1, 0],
];
const rings: IAutoMoviePlanContourWalks64Ring[] = [
  { id: "A", points: a },
  { id: "B", points: b },
];
function owner(point: AutoMovieVector3Tuple): IAutoMoviePlanContourWalks64Ring | undefined {
  return rings.find((ring) => ring.points.includes(point));
}
function identity(point: AutoMovieVector3Tuple): string | undefined {
  const ring = owner(point);
  return ring === undefined ? undefined : `${ring.id}${ring.points.indexOf(point)}`;
}

describe("planContourWalks64", () => {
  test("resolves one ring as its own points", () => {
    const plans = planContourWalks64(owner, identity, () => {}, new Map());
    assert.equal(plans.resolve(rings, [1]), b);
  });

  test("skips a single ring and an already prepared selection", () => {
    const walks = new Map([['["A","B"]', [a[0]!, a[2]!]]]);
    const plans = planContourWalks64(owner, identity, () => {}, walks);
    assert.equal(plans.prepare(rings, [0]), undefined);
    assert.equal(plans.prepare(rings, [0, 1]), undefined);
  });

  test("expands a prepared walk through the skipped points of each shared ring", () => {
    // The walk visits A0 and A2; A1 and A3 lie between them on ring A.
    const walks = new Map([['["A","B"]', [a[0]!, a[2]!]]]);
    const plans = planContourWalks64(owner, identity, () => {}, walks);
    assert.deepEqual(plans.resolve(rings, [0, 1]), [a[0], a[1], a[2], a[3]]);
  });

  test("refuses an unprepared walk and preparation after resolution", () => {
    const plans = planContourWalks64(owner, identity, () => {}, new Map());
    assert.throws(() => plans.resolve(rings, [0, 1]), /was not prepared before emission/);
    assert.throws(() => plans.prepare(rings, [0, 1]), /preparation followed surface resolution/);
  });
});
