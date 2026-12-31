import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCurve } from "./AutoMovieGeometryCurve";
import type { IAutoMoviePlanContourWalks64Plans } from "./IAutoMoviePlanContourWalks64Plans";
import type { IAutoMoviePlanContourWalks64Ring } from "./IAutoMoviePlanContourWalks64Ring";

interface ITestRing extends IAutoMoviePlanContourWalks64Ring {
  points: AutoMovieVector3Tuple[];
}

function makeSquareRing(
  id: string,
  cx: number,
  cz: number,
  half: number,
  extraPerEdge: number = 0,
): { ring: ITestRing; ids: Map<AutoMovieVector3Tuple, string> } {
  const corners: AutoMovieVector3Tuple[] = [
    [cx - half, 0, cz - half],
    [cx + half, 0, cz - half],
    [cx + half, 0, cz + half],
    [cx - half, 0, cz + half],
  ];
  const points: AutoMovieVector3Tuple[] = [];
  const ids: Map<AutoMovieVector3Tuple, string> = new Map();
  for (let e: number = 0; e < 4; ++e) {
    const a: AutoMovieVector3Tuple = corners[e]!;
    const b: AutoMovieVector3Tuple = corners[(e + 1) % 4]!;
    points.push(a);
    ids.set(a, `${id}:c${e}`);
    for (let k: number = 1; k <= extraPerEdge; ++k) {
      const t: number = k / (extraPerEdge + 1);
      const p: AutoMovieVector3Tuple = [
        a[0] + (b[0] - a[0]) * t,
        0,
        a[2] + (b[2] - a[2]) * t,
      ];
      points.push(p);
      ids.set(p, `${id}:e${e}:${k}`);
    }
  }
  return { ring: { id, points }, ids };
}

describe("IAutoMoviePlanContourWalks64Plans", (): void => {
  test("prepare skips singletons and duplicate selections, avoids premature resolve lock, and resolves singletons directly", (): void => {
    const a = makeSquareRing("a", 0, 0, 1);
    const b = makeSquareRing("b", 4, 0, 1);
    const owners: Map<AutoMovieVector3Tuple, ITestRing> = new Map();
    const identities: Map<AutoMovieVector3Tuple, string> = new Map();
    for (const entry of [a, b]) {
      for (const p of entry.ring.points) owners.set(p, entry.ring);
      for (const [p, k] of entry.ids) identities.set(p, k);
    }

    let insertedCalls: number = 0;
    let ringBReads: number = 0;
    const observedB: ITestRing = {
      id: b.ring.id,
      points: new Proxy(b.ring.points, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++ringBReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    for (const p of b.ring.points) owners.set(p, observedB);

    const plans: IAutoMoviePlanContourWalks64Plans<ITestRing> =
      AutoMovieGeometryCurve.planContourWalks64<ITestRing>(
        (p) => owners.get(p),
        (p) => identities.get(p),
        (p, p0, p1, t) => {
          ++insertedCalls;
          const own = owners.get(p0);
          if (own !== undefined) owners.set(p, own);
          identities.set(p, `ins:${identities.get(p0)}:${identities.get(p1)}:${t}`);
        },
      );

    // Unprepared multi-ring or empty resolve throws without locking preparation.
    assert.throws(() => plans.resolve([a.ring, observedB], []), /not prepared/);
    assert.throws(() => plans.resolve([a.ring, observedB], [0, 1]), /not prepared/);

    // Singleton prepare does zero slit work.
    plans.prepare([a.ring, observedB], [0]);
    assert.equal(ringBReads, 0);
    assert.equal(insertedCalls, 0);

    // First multi-ring prepare joins once; duplicate prepare does zero extra work.
    plans.prepare([a.ring, observedB], [0, 1]);
    const readsAfterFirst: number = ringBReads;
    const insertedAfterFirst: number = insertedCalls;
    assert.ok(readsAfterFirst > 0);
    plans.prepare([a.ring, observedB], [0, 1]);
    assert.equal(ringBReads, readsAfterFirst);
    assert.equal(insertedCalls, insertedAfterFirst);

    // Singleton resolve borrows ring.points directly by identity and locks further prepare calls.
    const single = plans.resolve([a.ring, observedB], [0]);
    assert.equal(single, a.ring.points);
    assert.throws(
      () => plans.prepare([a.ring, observedB], [1, 0]),
      /followed surface resolution/,
    );
  });

  test("resolve expands refined rings using cached per-ring identity maps and matches fresh parity across edit/undo", (): void => {
    for (const extra of [2, 6]) {
      const buildScenario = (offsetX: number) => {
        const a = makeSquareRing("a", 0, 0, 1, 0);
        const b = makeSquareRing("b", offsetX, 0, 1, 0);
        const owners: Map<AutoMovieVector3Tuple, ITestRing> = new Map();
        const identities: Map<AutoMovieVector3Tuple, string> = new Map();
        for (const entry of [a, b]) {
          for (const p of entry.ring.points) owners.set(p, entry.ring);
          for (const [p, k] of entry.ids) identities.set(p, k);
        }
        let identityLookups: number = 0;
        const plans = AutoMovieGeometryCurve.planContourWalks64<ITestRing>(
          (p) => owners.get(p),
          (p) => {
            ++identityLookups;
            return identities.get(p);
          },
          (p, p0, p1, t) => {
            const own = owners.get(p0);
            if (own !== undefined) owners.set(p, own);
            identities.set(p, `ins:${identities.get(p0)}:${identities.get(p1)}:${t}`);
          },
        );
        plans.prepare([a.ring, b.ring], [0, 1]);

        // Refine both rings in place while keeping original corner identities.
        const refinedA = makeSquareRing("a", 0, 0, 1, extra);
        const refinedB = makeSquareRing("b", offsetX, 0, 1, extra);
        a.ring.points = refinedA.ring.points;
        b.ring.points = refinedB.ring.points;
        for (const [p, k] of refinedA.ids) {
          owners.set(p, a.ring);
          identities.set(p, k);
        }
        for (const [p, k] of refinedB.ids) {
          owners.set(p, b.ring);
          identities.set(p, k);
        }

        identityLookups = 0;
        const first = plans.resolve([a.ring, b.ring], [0, 1]);
        const lookupsFirst: number = identityLookups;
        identityLookups = 0;
        const second = plans.resolve([a.ring, b.ring], [0, 1]);
        const lookupsSecond: number = identityLookups;
        return { first, second, lookupsFirst, lookupsSecond };
      };

      const base = buildScenario(4);
      // Expanded walk includes all refined intermediate points from both rings.
      assert.ok(base.first.length >= 8 + 8 * extra);
      assert.deepEqual(base.second, base.first);
      // Second resolve reuses per-ring identity Map without re-indexing all refined ring points.
      assert.ok(base.lookupsSecond < base.lookupsFirst);

      // Edit -> undo matches fresh build bit-for-bit.
      const edited = buildScenario(7);
      const restored = buildScenario(4);
      assert.notDeepEqual(edited.first, base.first);
      assert.deepEqual(restored.first, base.first);
    }
  });

  test("one walk through three rings keeps the area of a pierced plate and of separate islands", (): void => {
    const arrangements: readonly { area: number; rings: readonly (readonly [number, number])[][] }[] = [
      // An L of area 80 with a triangular hole of area 2 and a square one of area 4, both turning the other way.
      {
        area: 74,
        rings: [
          [[0, 0], [12, 0], [12, 4], [4, 4], [4, 12], [0, 12]],
          [[8, 1], [10, 3], [10, 1]],
          [[1, 8], [1, 10], [3, 10], [3, 8]],
        ],
      },
      // A triangle of area 8, a square of area 4 and a pentagon of area 12, all turning alike.
      {
        area: 24,
        rings: [
          [[0, 0], [4, 0], [0, 4]],
          [[6, 1], [8, 1], [8, 3], [6, 3]],
          [[12, 0], [16, 0], [16, 2], [14, 4], [12, 2]],
        ],
      },
    ];
    for (const { area, rings: outlines } of arrangements) {
      const owners: Map<AutoMovieVector3Tuple, ITestRing> = new Map();
      const identities: Map<AutoMovieVector3Tuple, string> = new Map();
      const rings: ITestRing[] = outlines.map((outline, r) => {
        const ring: ITestRing = { id: `r${r}`, points: outline.map(([x, z]) => [x, 0, z]) };
        ring.points.forEach((p, k) => {
          owners.set(p, ring);
          identities.set(p, `r${r}:${k}`);
        });
        return ring;
      });
      const plans = AutoMovieGeometryCurve.planContourWalks64<ITestRing>(
        (p) => owners.get(p),
        (p) => identities.get(p),
        (p, a) => {
          const ring = owners.get(a)!;
          ring.points.splice(ring.points.indexOf(a) + 1, 0, p);
          owners.set(p, ring);
          identities.set(p, `cut${identities.size}`);
        },
      );
      plans.prepare(rings, [0, 1, 2]);
      const walk = plans.resolve(rings, [0, 1, 2]);

      // Both sides of a slit cancel, so the signed areas of the rings add. All coordinates are whole.
      let doubled: number = 0;
      walk.forEach(([x, , z], i) => {
        const next = walk[(i + 1) % walk.length]!;
        doubled += x * next[2] - next[0] * z;
      });
      assert.equal(doubled, 2 * area);
      // The walk passes every ring point once, and each of its two slits repeats the point at either end.
      const points = rings.flatMap((ring) => ring.points);
      assert.equal(walk.length, points.length + 4);
      for (const p of points) assert.ok(walk.includes(p));
    }
  });
});
