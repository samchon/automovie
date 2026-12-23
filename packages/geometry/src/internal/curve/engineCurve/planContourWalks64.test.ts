import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { planContourWalks64 } from "./planContourWalks64";
import type {
  IAutoMoviePlanContourWalks64Ring,
} from "../../../geometry/curve/IAutoMoviePlanContourWalks64Ring";

function prepare() {
  const rings: IAutoMoviePlanContourWalks64Ring[] = [
    { id: "A", points: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] },
    { id: "B", points: [[5, 0, 0], [6, 0, 0], [6, 1, 0]] },
    // Nearest to the middle of A's second side, so its slit cuts that side.
    { id: "C", points: [[3, 0.5, 0], [4, 0, 0], [4, 1, 0]] },
  ];
  const cuts: AutoMovieVector3Tuple[] = [];
  const owner = (point: AutoMovieVector3Tuple) => rings.find((ring) => ring.points.includes(point));
  const plans = planContourWalks64(owner, (point) => {
    const ring = owner(point);
    return ring && `${ring.id}${ring.points.indexOf(point)}`;
  }, (point) => { cuts.push(point); });
  return { rings, cuts, plans };
}

describe("planContourWalks64", () => {
  test("resolves one ring as its own points", () => {
    const { rings, plans } = prepare();
    plans.prepare(rings, [1]);
    assert.equal(plans.resolve(rings, [1]), rings[1]!.points);
  });

  test("cuts a slit once for one selection of rings", () => {
    const { rings, cuts, plans } = prepare();
    plans.prepare(rings, [0, 2]);
    plans.prepare(rings, [0, 2]);
    assert.deepEqual(cuts, [[1, 0.5, 0]]);
  });

  test("expands a prepared walk through a point later cut into a shared ring", () => {
    const { rings, plans } = prepare();
    plans.prepare(rings, [0, 1]);
    const [a0, a1, a2, a3] = rings[0]!.points;
    const [b0, b1, b2] = rings[1]!.points;
    const cut: AutoMovieVector3Tuple = [1, 0.25, 0];
    rings[0]!.points.splice(2, 0, cut);
    assert.deepEqual(plans.resolve(rings, [0, 1]), [a1, cut, a2, a3, a0, a1, b0, b1, b2, b0]);
  });

  test("refuses an unprepared walk and preparation after resolution", () => {
    const { rings, plans } = prepare();
    assert.throws(() => plans.resolve(rings, [0, 1]), /was not prepared before emission/);
    assert.throws(() => plans.prepare(rings, [0, 1]), /preparation followed surface resolution/);
  });
});
