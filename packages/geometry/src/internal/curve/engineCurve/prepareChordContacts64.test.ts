import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRefineContourInteractions64Ring } from "../../../geometry/curve/IAutoMovieRefineContourInteractions64Ring";
import { orient2d } from "../../binary64/orient2d";
import { prepareChordContacts64 } from "./prepareChordContacts64";

type Ring = IAutoMovieRefineContourInteractions64Ring;

/** A circle in the plane of x and z, whose chords cut inside it. */
function circle(id: string, count: number, radius: number, turned: number, winding: 1 | -1): Ring {
  return {
    id, winding,
    points: Array.from({ length: count }, (_, k): AutoMovieVector3Tuple => {
      const angle: number = turned + (winding * 2 * Math.PI * k) / count;
      return [radius * Math.cos(angle), 0, radius * Math.sin(angle)];
    }),
  };
}

/** Whether two chords meet, asked of every pair. */
function meets(a: Ring, b: Ring, i: number, j: number): boolean {
  const [p, q] = [a.points[i]!, a.points[(i + 1) % a.points.length]!];
  const [r, s] = [b.points[j]!, b.points[(j + 1) % b.points.length]!];
  const side = (u: AutoMovieVector3Tuple, v: AutoMovieVector3Tuple, w: AutoMovieVector3Tuple): number =>
    Math.sign(orient2d(u[0], u[2], v[0], v[2], w[0], w[2]));
  return side(p, q, r) * side(p, q, s) <= 0 && side(r, s, p) * side(r, s, q) <= 0;
}

/** Put the middle of its arc into a chord, and give the index and the count that the search is told. */
function halve(ring: Ring, chord: number, radius: number): [number, number] {
  const [p, q] = [ring.points[chord]!, ring.points[(chord + 1) % ring.points.length]!];
  const middle: [number, number] = [p[0] + q[0], p[2] + q[2]];
  const size: number = radius / Math.hypot(...middle);
  const added: AutoMovieVector3Tuple = [middle[0] * size, 0, middle[1] * size];
  const at: number = ring.winding > 0 ? chord : (chord + 1) % ring.points.length;
  const kept: AutoMovieVector3Tuple = ring.points[at]!;
  ring.points.splice(at, 1, ...(ring.winding > 0 ? [kept, added] : [added, kept]));
  return [at, 2];
}

describe("prepareChordContacts64", (): void => {
  for (const winding of [1, -1] as const)
    test(`finds the first pair that a comparison of all finds, over rings that wind by ${winding}`, (): void => {
      const [a, b]: Ring[] = [circle("a", 24, 1, 0, winding), circle("b", 24, 0.999, 0.13, winding)];
      let asked: number = 0;
      let all: number = 0;
      const contacts = prepareChordContacts64(a!, b!, [0, 2], (i, j): boolean => {
        ++asked;
        return meets(a!, b!, i, j);
      });
      let splits: number = 0;
      for (;;) {
        let first: [number, number] | undefined;
        for (let i: number = 0; i < a!.points.length && !first; ++i)
          for (let j: number = 0; j < b!.points.length && !first; ++j) {
            ++all;
            if (meets(a!, b!, i, j)) first = [i, j];
          }
        const found = contacts.next();
        assert.deepEqual(found, first);
        if (found === undefined) break;
        // Either ring is split in turn, the other one's radius as it is.
        const second: boolean = splits++ % 3 === 2;
        contacts.split(second ? b! : a!, ...(second
          ? halve(b!, found[1], 0.999)
          : halve(a!, found[0], 1)));
      }
      assert.ok(splits > 20 && a!.points.length > 40 && b!.points.length > 24);
      // Each chord meets the extents of few others, and after a split only the new ones are asked.
      assert.ok(asked < 12 * (a!.points.length + b!.points.length), `${asked}`);
      assert.ok(all > 20 * asked, `${all} against ${asked}`);
    });

  test("asks nothing of rings that lie apart, and every overlap of rings that do not", (): void => {
    const a: Ring = circle("a", 8, 1, 0, 1);
    const far: Ring = { ...circle("b", 8, 1, 0, 1) };
    far.points = far.points.map(([x, y, z]): AutoMovieVector3Tuple => [x, y, z + 5]);
    const refused = (): boolean => assert.fail("asked");
    assert.equal(prepareChordContacts64(a, far, [0, 2], refused).next(), undefined);
    let asked: number = 0;
    const same = prepareChordContacts64(a, circle("b", 8, 1, 0, 1), [0, 2], (): boolean => (++asked, false));
    assert.equal(same.next(), undefined);
    assert.ok(asked >= 24, `${asked}`);
    assert.equal(same.next(), undefined);
    assert.ok(asked <= 64);
  });

  test("caches ring B chord extents in flat arrays instead of re-reading b.points during binary search (NM13)", (): void => {
    const count: number = 64;
    const a: Ring = circle("a", count, 1, 0, 1);
    const rawB: Ring = circle("b", count, 1.05, 0.04, 1);
    let bPointReads: number = 0;
    const b: Ring = {
      ...rawB,
      points: new Proxy(rawB.points, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) bPointReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const contacts = prepareChordContacts64(a, b, [0, 2], (): boolean => false);
    assert.equal(contacts.next(), undefined);
    // Single pass over b.points to build flat extents: <= 2 * count reads (vs 1200+ with span() in binary search).
    assert.ok(
      bPointReads <= 2 * count,
      `expected <= ${2 * count} b.points reads, got ${bPointReads}`,
    );
  });
});
