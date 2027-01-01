import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { carryMotion } from "../test/carryMotion";
import { cutSections } from "./cutSections";
import { momentWithin } from "./momentWithin";

class CountingOrderBodies extends Int32Array<ArrayBuffer> {
  static includesCalls: number = 0;
  static iteratorReads: number = 0;

  public constructor(values: number | ArrayLike<number>) {
    super((typeof values === "number" ? values : Array.from(values)) as number);
  }

  public override includes(searchElement: number, fromIndex?: number): boolean {
    ++CountingOrderBodies.includesCalls;
    return super.includes(searchElement, fromIndex);
  }

  public override filter(
    predicate: (value: number, index: number, array: this) => unknown,
    thisArg?: unknown,
  ): Int32Array<ArrayBuffer> {
    return new CountingOrderBodies(super.filter(predicate, thisArg));
  }

  public override [Symbol.iterator](): IterableIterator<number> {
    const iterator: IterableIterator<number> = super[Symbol.iterator]();
    return {
      next: (): IteratorResult<number> => {
        const next: IteratorResult<number> = iterator.next();
        if (!next.done) ++CountingOrderBodies.iteratorReads;
        return next;
      },
      [Symbol.iterator](): IterableIterator<number> {
        return this;
      },
    };
  }
}

function orderOf(bodies: readonly IAutoMovieStagedBody[]): CountingOrderBodies {
  return new CountingOrderBodies(Array.from(bodies.keys()));
}

test("N and 2N simultaneous free-to-free placement changes rebuild the order at most once and reuse identity", () => {
  const base = carryMotion(2);
  const template = base.bodies[0]!.placements[0]!;
  const free = (start: number, end: number): IAutoMovieStagedBody["placements"][number] =>
    ({ ...template, type: "free", interval: { start, end } });
  for (const count of [8, 16]) {
    const interval: IAutoMovieMotionInterval = { start: 0, end: 2 };
    const bodies: IAutoMovieStagedBody[] = Array.from({ length: count }, (_, i) => ({
      ...base.bodies[0]!,
      id: `body-${i}`,
      exists: [interval],
      placements: [free(0, 1), free(1, 2)],
    }));
    const motion: IAutoMovieStagedMotion = {
      ...base,
      interval,
      bodies,
      relations: [],
      orders: [{ interval, bodies: orderOf(bodies) }],
    };
    const every: boolean[] = bodies.map(() => true);
    CountingOrderBodies.includesCalls = 0;
    CountingOrderBodies.iteratorReads = 0;
    const { sections } = cutSections(motion, every, null);
    assert.equal(sections.length, 2);
    assert.equal(sections[0]!.order, sections[1]!.order);
    assert.deepEqual([...sections[0]!.order], Array.from({ length: count }, (_, i) => i));
    assert.equal(CountingOrderBodies.includesCalls, 0);
    assert.ok(
      CountingOrderBodies.iteratorReads <= 4 * count,
      `N=${count}: order iteration reads ${CountingOrderBodies.iteratorReads}`,
    );
    for (const [second, side, index] of [[0.5, "right", 0], [1.5, "right", 1]] as const) {
      const one = cutSections(motion, every, null, momentWithin(interval, second, side));
      assert.deepEqual(one.sections[0], sections[index]);
    }
  }
});

test("identical adjacent order intervals reuse the same order array", () => {
  const base = carryMotion(2);
  const bodies = base.bodies.slice(0, 3);
  const every: boolean[] = bodies.map(() => true);
  const motion: IAutoMovieStagedMotion = {
    ...base,
    bodies,
    relations: [],
    orders: [
      { interval: { start: 0, end: 1 }, bodies: orderOf(bodies) },
      { interval: { start: 1, end: 2 }, bodies: orderOf(bodies) },
    ],
  };
  CountingOrderBodies.includesCalls = 0;
  const { sections } = cutSections(motion, every, null);
  assert.equal(sections.length, 3);
  assert.equal(sections[0]!.order, sections[1]!.order);
  assert.equal(CountingOrderBodies.includesCalls, 0);
  assert.deepEqual(cutSections(motion, every, null).sections, sections);
  for (const [second, side, index] of [[0.5, "right", 0], [1.5, "right", 1]] as const) {
    const one = cutSections(motion, every, null, momentWithin(motion.interval, second, side));
    assert.deepEqual(one.sections[0].order, sections[index]!.order);
  }
});

test("changing a held ancestor updates a subset-requested order and matches fresh reads", () => {
  const base = carryMotion(2);
  const body = base.bodies[0]!;
  const interval: IAutoMovieMotionInterval = { start: 0, end: 2 };
  const free = (start: number, end: number): IAutoMovieStagedBody["placements"][number] =>
    ({ ...body.placements[0]!, type: "free", interval: { start, end } });
  const held = (start: number, end: number, parent: number): IAutoMovieStagedBody["placements"][number] =>
    ({ ...free(start, end), type: "held", relation: 0, body: parent, link: 0 });
  const bodies: IAutoMovieStagedBody[] = [
    { ...body, id: "parent-0", exists: [interval], placements: [free(0, 2)] },
    { ...body, id: "child", exists: [interval], placements: [held(0, 1, 0), held(1, 2, 2)] },
    { ...body, id: "parent-2", exists: [interval], placements: [free(0, 2)] },
  ];
  const motion: IAutoMovieStagedMotion = {
    ...base,
    interval,
    bodies,
    relations: [],
    orders: [{ interval, bodies: orderOf(bodies) }],
  };
  const computed: boolean[] = bodies.map(() => true);
  const asked: boolean[] = [false, true, false];
  CountingOrderBodies.includesCalls = 0;
  const { sections } = cutSections(motion, computed, asked);
  assert.equal(sections.length, 2);
  assert.deepEqual([...sections[0]!.order], [0, 1]);
  assert.deepEqual([...sections[1]!.order], [1, 2]);
  assert.equal(CountingOrderBodies.includesCalls, 0);
  assert.deepEqual(cutSections(motion, computed, asked).sections, sections);
  for (const [second, side, index] of [[0.5, "right", 0], [1.5, "right", 1]] as const) {
    const one = cutSections(motion, computed, asked, momentWithin(interval, second, side));
    assert.deepEqual(one.sections[0].order, sections[index]!.order);
  }
});

test("a placement gap removes and restores a body in the order on both sides", () => {
  const base = carryMotion(2);
  const body = base.bodies[0]!;
  const interval: IAutoMovieMotionInterval = { start: 0, end: 3 };
  const free = (start: number, end: number): IAutoMovieStagedBody["placements"][number] =>
    ({ ...body.placements[0]!, type: "free", interval: { start, end } });
  const bodies: IAutoMovieStagedBody[] = [
    { ...body, id: "always", exists: [interval], placements: [free(0, 3)] },
    { ...body, id: "gapped", exists: [interval], placements: [free(0, 1), free(2, 3)] },
  ];
  const motion: IAutoMovieStagedMotion = {
    ...base,
    interval,
    bodies,
    relations: [],
    orders: [{ interval, bodies: orderOf(bodies) }],
  };
  const every: boolean[] = [true, true];
  const { sections } = cutSections(motion, every, null);
  assert.deepEqual(sections.map(({ order }) => [...order]), [[0, 1], [0], [0, 1]]);
  assert.deepEqual([...sections[0]!.order], [...sections[2]!.order]);
  for (const [second, side, index] of [[0.5, "right", 0], [1.5, "right", 1], [2.5, "right", 2]] as const) {
    const one = cutSections(motion, every, null, momentWithin(interval, second, side));
    assert.deepEqual(one.sections[0], sections[index]);
  }
});
