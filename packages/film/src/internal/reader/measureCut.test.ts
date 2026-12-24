import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICutView } from "./ICutView";
import type { IShotReader } from "./IShotReader";
import { cutView } from "./cutView";
import { measureCut } from "./measureCut";

type Subjects = Readonly<Record<string, readonly (IAutoMovieVector3 | null)[]>>;

/** A camera that sees a square of 90 degrees, forward along -z or turned half about the up axis. */
function view(position: IAutoMovieVector3, back: boolean, subjects: Subjects): ICutView {
  const rotation: IAutoMovieQuaternion = back ? { x: 0, y: 1, z: 0, w: 0 } : { x: 0, y: 0, z: 0, w: 1 };
  return cutView({
    camera: () => ({ success: true, value: { camera: { position, rotation },
      projection: { near: 0.1, far: 100, left: -0.1, right: 0.1, top: 0.1, bottom: -0.1 } } }),
    inputs: { regions: new Map(Object.entries(subjects)) },
    staged: { tolerance: { distance: 0.001 }, follow: () => ({ filmSecond: 0, place: (point: unknown) => point }) },
  } as unknown as IShotReader, 0);
}

/** A flat upright mark one metre high. */
function mark(x: number, z: number = 0): readonly IAutoMovieVector3[] {
  return [{ x, y: -0.5, z }, { x, y: 0.5, z }];
}

const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const TWO: Subjects = { horse: mark(-1), cart: mark(1) };

test("a camera beyond the line sees the other side and the other order", (): void => {
  const { pairs, subjects } = measureCut(view(FRONT, false, TWO), view({ ...FRONT, z: -4 }, true, TWO));
  assert.deepEqual(pairs, [{ a: "horse", b: "cart",
    outgoing: { side: "right", first: "horse" }, incoming: { side: "left", first: "cart" } }]);
  for (const { missing, size, turn } of subjects) {
    assert.equal(missing, null);
    assert.ok(Math.abs(size!) < 1e-12);
    // Four metres ahead and one aside on both sides of the line.
    assert.ok(Math.abs(turn! - 2 * Math.atan(4)) < 1e-12);
  }
});

test("half the distance is one doubling of the size without a turn", (): void => {
  const [subject] = measureCut(view(FRONT, false, { cart: mark(0) }), view({ ...FRONT, z: 2 }, false, { cart: mark(0) })).subjects;
  assert.ok(Math.abs(subject!.size! - 1) < 1e-12);
  assert.equal(subject!.turn, 0);
});

test("names what has no measure", (): void => {
  const lost: ReturnType<typeof measureCut> = measureCut(view(FRONT, false, { ...TWO, dog: mark(0), bird: [null] }),
    view(FRONT, false, { horse: mark(-1), cart: mark(1, 6), dog: mark(0), bird: [null], cat: mark(0) }));
  assert.deepEqual(lost.subjects.map(({ id, missing }) => [id, missing]),
    [["horse", null], ["cart", "incoming"], ["dog", null], ["bird", "both"]]);
  assert.deepEqual(lost.pairs[0]!.incoming, { side: null, first: null });
  // One above the other, and one behind the other: no line on the ground, and a camera on the line.
  const above: Subjects = { low: mark(0), high: [{ x: 0, y: 1, z: 0 }, { x: 0, y: 2, z: 0 }] };
  const behind: Subjects = { low: mark(0), high: mark(0, -2) };
  const [pair] = measureCut(view(FRONT, false, above), view(FRONT, false, behind)).pairs;
  assert.deepEqual([pair!.outgoing, pair!.incoming], [{ side: null, first: null }, { side: null, first: null }]);
});
