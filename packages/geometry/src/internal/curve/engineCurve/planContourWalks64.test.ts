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

  test("cuts a further slit into an edge that the last one divided", () => {
    // B cuts the right side of the square at its middle. C is nearest to the inside of either half of that side.
    for (const y of [0.5, 3.5]) {
      const rings: IAutoMoviePlanContourWalks64Ring[] = [
        { id: "A", points: [[0, 0, 0], [4, 0, 0], [4, 4, 0], [0, 4, 0]] },
        { id: "B", points: [[6, 2, 0], [8, 1, 0], [8, 3, 0]] },
        { id: "C", points: [[4.5, y, 0], [5.5, y - 0.25, 0], [5.5, y + 0.25, 0]] },
      ];
      const owner = (point: AutoMovieVector3Tuple) => rings.find((ring) => ring.points.includes(point));
      const middle = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0];
      const cuts: AutoMovieVector3Tuple[] = [];
      const plans = planContourWalks64(owner, (point) => {
        const ring = owner(point);
        return ring && `${ring.id}${ring.points.indexOf(point)}`;
      }, (point, a, b) => {
        const { points } = owner(a)!;
        const at: number = points.indexOf(a);
        assert.equal(points[(at + 1) % points.length], b, "the ends of a cut edge are neighbours in its ring");
        cuts.push([...point]);
        points.splice(at + 1, 0, middle(a, point), point, middle(point, b));
      });
      plans.prepare(rings, [0, 1, 2]);
      assert.deepEqual(cuts, [[4, 2, 0], [4, y, 0]]);
      const walk = plans.resolve(rings, [0, 1, 2]);
      // The walk passes every ring point once, and each of its two slits repeats the point at either end.
      const points = rings.flatMap((ring) => ring.points);
      assert.equal(points.length, 16);
      assert.equal(walk.length, 16 + 4);
      assert.deepEqual(new Set(walk), new Set(points));
      walk.forEach((p, i) => {
        const q = walk[(i + 1) % walk.length]!;
        const ring = owner(p)!;
        if (owner(q) === ring) assert.equal(ring.points[(ring.points.indexOf(p) + 1) % ring.points.length], q);
      });
    }
  });

  test("expands a walk once for all its readers and refuses again after a failure", () => {
    const { rings } = prepare();
    const [a, b] = [rings[0]!, rings[1]!];
    const owners = new Map(rings.flatMap((ring) => ring.points.map((point) => [point, ring] as const)));
    const names = new Map(rings.flatMap((ring) => ring.points.map((point, k) => [point, `${ring.id}${k}`] as const)));
    let reads: number = 0;
    const plans = planContourWalks64((point) => owners.get(point), (point) => {
      ++reads;
      return names.get(point);
    }, (): void => {});
    plans.prepare(rings, [0, 1]);
    // The walk still names this corner, but its ring no longer holds it.
    const [corner] = a.points.splice(2, 1);
    const lost = /Prepared slit endpoint left its shared generating contour/;
    assert.throws(() => plans.resolve(rings, [0, 1]), lost);
    assert.throws(() => plans.resolve(rings, [0, 1]), lost);
    a.points.splice(2, 0, corner!);
    const fresh = planContourWalks64((point) => owners.get(point), (point) => {
      ++reads;
      return names.get(point);
    }, (): void => {});
    fresh.prepare([a, b], [0, 1]);
    const walk = fresh.resolve([a, b], [0, 1]);
    const once: number = reads;
    assert.equal(fresh.resolve([a, b], [0, 1]), walk);
    assert.equal(reads, once);
  });

  test("refuses an unprepared walk and preparation after resolution", () => {
    const { rings, plans } = prepare();
    assert.throws(() => plans.resolve(rings, [0, 1]), /was not prepared before emission/);
    // Nothing was resolved, so the walk can still be prepared.
    plans.prepare(rings, [0, 1]);
    assert.equal(plans.resolve(rings, [0, 1]).length, 4 + 3 + 2);
    assert.throws(() => plans.prepare(rings, [0, 2]), /preparation followed surface resolution/);
  });
});
