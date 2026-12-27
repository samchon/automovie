import type { IAutoMovieResolvedFrame, IAutoMovieResolvedFrameDerived } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { movingTrack } from "../test/movingTrack";
import { readTracks } from "./readTracks";
import { trackKnots } from "./trackKnots";
import { prepareTrackComparison } from "./prepareTrackComparison";

const NAME = { type: "body", body: "cart" } as const;
const CART: IAutoMovieResolvedFrame = {
  type: "fixed", body: 0, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};
const derive = (rule: IAutoMovieResolvedFrameDerived["rule"], of: IAutoMovieResolvedFrame): IAutoMovieResolvedFrameDerived =>
  ({ type: "derived", rule, of: [of], bodies: new Int32Array(0), statements: new Int32Array(0), moment: rule.type === "held" ? 0 : -1 });
const without = (id: string): IAutoMovieResolvedFrameDerived => derive({ type: "base", frame: NAME, without: [id] }, CART);
const beside = (of: IAutoMovieResolvedFrame): IAutoMovieResolvedFrameDerived =>
  derive({ type: "offset", from: NAME, by: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, of);

describe("Frames of another movement", (): void => {
  const track = movingTrack(without("pulls"), { x: 2, y: 0, z: 0 }, { start: 1, end: 3 });

  test("one is found by what it says, however deep it lies, and only while it is known", (): void => {
    const asked = without("pulls");
    const [read, ...more] = readTracks([track], [beside(asked)], 2, "right");
    assert.equal(more.length, 0);
    assert.equal(read!.frame, asked);
    assert.deepEqual([read!.at.position, read!.velocity!.linear], [{ x: 2, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }]);
    for (const [frame, second] of [[without("pushes"), 2], [asked, 0.5], [asked, 3.5]] as const)
      assert.deepEqual(readTracks([track], [frame], second, "right"), []);
  });

  test("at both ends of its time it moves as it does inside", (): void => {
    for (const [second, side] of [[1, "left"], [3, "right"]] as const)
      assert.deepEqual(readTracks([track], [without("pulls")], second, side)[0]!.velocity!.linear, { x: 2, y: 0, z: 0 });
  });

  test("one inside a frame that stays from another moment is not read at this one", (): void => {
    const held = derive({ type: "held", frame: NAME, at: { type: "instant", id: "then" } }, without("pulls"));
    assert.deepEqual([readTracks([track], [held], 2, "right"), trackKnots([track], [held])], [[], []]);
    assert.deepEqual([...new Set(trackKnots([track], [beside(without("pulls"))]))], [1, 3]);
  });

  test("a later track of the same frame changes the answer at both ends and inside", (): void => {
    const frame = without("pulls");
    const at = (start: number, x: number) => movingTrack(without("pulls"), { x, y: 0, z: 0 }, { start, end: start + 1 });
    const early = at(0, 1);
    const fast = at(2, 2);
    const slow = at(2, 1);
    const former = [early, fast];
    const next = [early, slow];
    const same = prepareTrackComparison(former, next);
    assert.ok(same([without("other")]));
    assert.ok(!same([frame]));
    assert.ok(!same([beside(frame)]));
    for (const second of [2, 2.5, 3])
      for (const side of ["left", "right"] as const) {
        const speed = (tracks: typeof former) => readTracks(tracks, [frame], second, side)[0]!.velocity!.linear.x;
        assert.deepEqual([speed(former), speed(next)], [2, 1]);
        assert.deepEqual([speed([slow, fast]), speed([fast, slow])], [1, 2]);
      }
    for (const changed of [[early], [early, slow], [early, fast, slow], [early, at(1, 2)]]) {
      assert.ok(!prepareTrackComparison(former, changed)([frame]));
      assert.ok(!prepareTrackComparison(changed, former)([frame]));
    }
    assert.ok(!prepareTrackComparison([slow, fast], [fast, slow])([frame]));
    assert.ok(prepareTrackComparison(former, [at(0, 1), at(2, 2)])([frame]));
  });

  test("two looks are alike while every frame that is read goes the same way", (): void => {
    const [slow, held] = [movingTrack(without("pulls"), { x: 1, y: 0, z: 0 }, { start: 1, end: 3 }), derive({ type: "held", frame: NAME, at: { type: "instant", id: "then" } }, without("pulls"))];
    const again = movingTrack(without("pulls"), { x: 2, y: 0, z: 0 }, { start: 1, end: 3 });
    for (const frame of [beside(without("pulls")), held]) {
      assert.ok(prepareTrackComparison([track], [again])([frame]));
      assert.ok(!prepareTrackComparison([track], [slow])([frame]));
      assert.ok(!prepareTrackComparison([track], [])([frame]));
    }
    assert.ok(prepareTrackComparison([track], [slow])([CART]));
  });
});
