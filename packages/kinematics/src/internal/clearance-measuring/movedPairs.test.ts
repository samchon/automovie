import type { IAutoMovieResolvedPieces, IAutoMovieResolvedStaging, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { movedPairs } from "./movedPairs";
import { pairChanges } from "./pairChanges";

const [TABLE, CUP, PERSON]: readonly number[] = [0, 1, 2];
const [TRUNK, HAND]: readonly number[] = [0, 1];
const WHOLE = { start: 0, end: 2 };

const root = { parent: -1, first: 0, count: 0 };
/** A frame that lies on a link of a body. */
const on = (body: number, link: number) => ({ type: "fixed", body, link, site: -1 });

/** A table, a cup that the first relation puts onto it and the second one into a hand, and a person with one arm. */
const staging = {
  bodies: [{ rig: { links: [root] } }, { rig: { links: [root] } }, { rig: { links: [root, { parent: 0, first: 0, count: 1 }] } }],
  statements: [
    { frames: [on(TABLE!, 0), on(CUP!, 0)] },
    { frames: [on(PERSON!, HAND!), on(CUP!, 0)] },
    { frames: [{ type: "derived", rule: { type: "held" }, moment: 0, of: [on(TABLE!, 0)] }, on(CUP!, 0)] },
  ],
} as unknown as IAutoMovieResolvedStaging;

/** A root that goes along x by a rate. */
const goes = (from: number, rate: number): IAutoMovieStagedCurve => ({
  kind: "place", width: 3, times: Float64Array.of(from, from + 1), coefficients: Float64Array.of(0, rate, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
});

interface IStated {
  /** Metres a second of the table and of the person in the second half of the time. */
  readonly table?: number;
  readonly person?: number;

  /** Degrees of the arm in the second half of the time. */
  readonly arm?: number;

  /** What holds the cup in each half. */
  readonly holders?: readonly [number, number];
}

/** Two seconds of a movement. All of the first one is the same whatever is stated. */
function movement({ arm = 0, holders = [0, 0], person = 1, table = 1 }: IStated): readonly IAutoMovieResolvedPieces[] {
  const entry = (body: number, half: number, holder: number, rate: number, still: readonly number[]): IAutoMovieResolvedPieces => ({
    body, interval: { start: half, end: half + 1 }, holder, place: goes(half, rate), attitude: null,
    coordinates: still.map(() => null), still: Float64Array.from(still),
  });
  return [0, 1].flatMap((half) => [
    entry(TABLE!, half, -1, half === 0 ? 1 : table, []),
    entry(CUP!, half, holders[half]!, 0, []),
    entry(PERSON!, half, -1, half === 0 ? 1 : person, [half === 0 ? 0 : arm]),
  ]);
}

const [table, cup, trunk, hand] = [[TABLE, 0], [CUP, 0], [PERSON, TRUNK], [PERSON, HAND]].map(([body, link]) => ({ body: body!, link: link! }));

/** Which pairs have moved, and within which seconds. */
function compare(before: IStated, after: IStated) {
  const [old, now] = [movement(before), movement(after)];
  const [isMoved, changes] = [movedPairs(staging, old, now), pairChanges(staging, old, now)];
  return { isMoved, during: (a: typeof table, b: typeof table, time = WHOLE) => changes(a!, b!, time) };
}

describe("Links that keep their way to each other", (): void => {
  test("a slide changes the gap only after one branch leaves it", (): void => {
    const links = [root, { parent: 0, first: 0, count: 1 }, { ...root, parent: 1 }, { ...root, parent: 1 }];
    const rig = { ...staging, bodies: [{ rig: { links } }] } as unknown as IAutoMovieResolvedStaging;
    const a = { body: 0, link: 2 };
    const b = { body: 0, link: 3 };
    const free = { start: 1, end: 2 };
    const part = {
      link: a.link,
      place: standCurve("place", [0.5, 0, 0], free),
      attitude: standCurve("attitude", [0, 0, 0, 1], free),
    };
    const slide = (offset: number, released: boolean): readonly IAutoMovieResolvedPieces[] => [{
      body: 0, interval: WHOLE, holder: -1, place: null, attitude: null,
      coordinates: [null], still: Float64Array.of(offset), parted: released ? [part] : [],
    }];
    for (const released of [false, true]) {
      const before = slide(0, released);
      const after = slide(0.4, released);
      const changed = pairChanges(rig, before, after);
      assert.equal(movedPairs(rig, before, after)(a, b), released);
      assert.equal(changed(a, b, { start: 0, end: 1 }), null);
      assert.deepEqual(changed(a, b, WHOLE), released ? free : null);
      assert.deepEqual(changed(b, a, free), released ? free : null);
    }
  });

  test("what a table carries stays with it, wherever the table goes", (): void => {
    const { during, isMoved } = compare({}, { table: 2 });
    assert.equal(isMoved(table!, cup!), false);
    assert.equal(isMoved(cup!, trunk!), true);
    assert.equal(isMoved(trunk!, hand!), false);
    // The way of the cup in the world is that of the table, which differs in the second half alone.
    assert.deepEqual(during(cup, trunk), { start: 1, end: 2 });
    assert.equal(during(cup, trunk, { start: 0, end: 1 }), null);
    assert.equal(during(trunk, hand), null);
  });

  test("a joint moves what hangs on it against all others, and nothing below it", (): void => {
    const { during, isMoved } = compare({ holders: [1, 1] }, { arm: 30, holders: [1, 1] });
    assert.deepEqual([[trunk, hand], [hand, cup], [trunk, cup], [table, trunk]].map(([a, b]) => isMoved(a!, b!)), [true, false, true, false]);
    assert.deepEqual(during(trunk, hand), { start: 1, end: 2 });
    assert.equal(during(table, trunk), null);
  });

  test("a cup that goes from the table to a hand keeps its way only where neither of them moves otherwise", (): void => {
    const holders: IStated["holders"] = [0, 1];
    assert.equal(compare({ holders }, { holders }).isMoved(cup!, table!), false);
    // Both carry it a while, so it counts as moved against either of them.
    const { during, isMoved } = compare({ holders }, { holders, person: 2 });
    assert.deepEqual([isMoved(cup!, table!), isMoved(cup!, trunk!), isMoved(table!, trunk!)], [true, true, true]);
    assert.deepEqual(during(cup, table), { start: 1, end: 2 });
  });

  test("a holder that no link carries may follow a time, so the whole time counts", (): void => {
    const holders: IStated["holders"] = [2, 2];
    assert.deepEqual(compare({ holders }, { holders }).during(cup, trunk), WHOLE);
    assert.equal(compare({}, {}).during(cup, trunk), null);
  });

  test("without an earlier movement every pair has moved, and against itself none has", (): void => {
    const now = movement({});
    assert.equal(movedPairs(staging, null, now)(trunk!, hand!), true);
    assert.equal(movedPairs(staging, now, now)(cup!, trunk!), false);
  });

  test("C4: pairChanges groups pieces by body once across many queried bodies", (): void => {
    const bodyCount: number = 16;
    const manyStaging = {
      bodies: Array.from({ length: bodyCount }, () => ({ rig: { links: [root] } })),
      statements: [],
    } as unknown as IAutoMovieResolvedStaging;
    let bodyReads: number = 0;
    const makePieces = (rate: number): readonly IAutoMovieResolvedPieces[] =>
      Array.from({ length: bodyCount }, (_, body) => new Proxy({
        body, interval: { start: 0, end: 1 }, holder: -1,
        place: goes(0, rate), attitude: null, coordinates: [], still: new Float64Array(0),
      }, {
        get(target, prop, receiver) {
          if (prop === "body") ++bodyReads;
          return Reflect.get(target, prop, receiver);
        },
      }));
    const before = makePieces(1);
    const after = makePieces(2);
    const changed = pairChanges(manyStaging, before, after);
    for (let i: number = 0; i < bodyCount; ++i)
      assert.deepEqual(changed({ body: i, link: 0 }, { body: (i + 1) % bodyCount, link: 0 }, { start: 0, end: 1 }), { start: 0, end: 1 });
    // One grouping pass in findChanges + one grouping pass in rootOf (2 * 2 * bodyCount), not O(bodyCount^2).
    assert.ok(bodyReads <= 6 * bodyCount, `expected linear body reads <= ${6 * bodyCount}, got ${bodyReads}`);
  });
});
