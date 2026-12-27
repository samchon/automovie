import type { IAutoMovieResolvedFrame, IAutoMovieResolvedFrameFixed, IAutoMovieRig, IAutoMovieStagedMotion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { turnFrames } from "./turnFrames";

/** An arm that swings about the vertical of a post which goes along x. */
function createSwing(): IAutoMovieRig {
  const base: IAutoMovieRig = createBlockRig({ id: "post", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...base, links: [...base.links, { id: "arm", mass: null, solids: [] }],
    joints: [{
      id: "swing", parent: "postBody", child: "arm", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -360, most: 360 } }] },
    }],
  };
}

const { motion } = playStated({
  end: 2, statements: [], bodies: [{ id: "one", rig: createSwing(), place: [[0, 1], 0, 0], values: { swing: [0, 90] } }],
});

const frameAt = (link: number, position: IAutoMovieVector3): IAutoMovieResolvedFrameFixed =>
  ({ type: "fixed", body: 0, link, site: -1, transform: { ...TRIAL_ORIGIN, position } }) as IAutoMovieResolvedFrameFixed;

/** Where frames are at some seconds, and how often the curves of the motion are taken for that. */
function turn(frames: readonly IAutoMovieResolvedFrame[], seconds: readonly number[] = [1]) {
  let taken: number = 0;
  const counted: IAutoMovieStagedMotion = {
    ...motion, curves: motion.curves.map((curve) => ({ ...curve, get coefficients(): Float64Array {
      ++taken;
      return curve.coefficients;
    } })),
  };
  const { errors, turners } = turnFrames("test", counted, frames, frames.map((_, index) => ["frames", index]), 1e-6);
  assert.deepEqual(errors, []);
  const places = seconds.flatMap((second) => turners.map((at) => at(second, "right")));
  return { places, taken };
}

const isNear = (at: IAutoMovieVector3, [x, y, z]: readonly number[]): void =>
  assert.ok(Math.max(Math.abs(at.x - x!), Math.abs(at.y - y!), Math.abs(at.z - z!)) < 1e-9, JSON.stringify(at));

describe("Frames of a written motion that are placed together", (): void => {
  test("a frame turns with its link, and one of the world stays", (): void => {
    const world = { type: "fixed", body: -1, link: -1, site: -1, transform: { ...TRIAL_ORIGIN, position: { x: 7, y: 8, z: 9 } } } as IAutoMovieResolvedFrameFixed;
    const [hand, root, still] = turn([frameAt(1, { x: 1, y: 0, z: 0 }), frameAt(0, { x: 1, y: 0, z: 0 }), world]).places;
    // After one second the post is a metre along and the arm a quarter turn from x to -z.
    isNear(hand!.at.position, [1, 0, -1]);
    isNear(hand!.angular, [0, 90, 0]);
    isNear(root!.at.position, [2, 0, 0]);
    isNear(root!.angular, [0, 0, 0]);
    assert.deepEqual([still!.at, still!.angular], [world.transform, { x: 0, y: 0, z: 0 }]);
  });

  test("many frames of one link cost the motion of one, and stand where each one stands alone", (): void => {
    const frames = Array.from({ length: 8 }, (_, index) => frameAt(1, { x: index / 4, y: 0, z: index / 8 }));
    const [many, single] = [turn(frames), turn([frames[0]!])];
    assert.equal(many.taken, single.taken);
    assert.deepEqual(many.places, frames.map((frame) => turn([frame]).places[0]));
  });

  test("a second that is asked again is not placed again, and a new one is", (): void => {
    const [first, again, half, back] = turn([frameAt(1, { x: 1, y: 0, z: 0 })], [1, 1, 0.5, 1]).places;
    // Each placing makes a speed of its own, so the same one tells that nothing was placed again.
    assert.equal(again!.angular, first!.angular);
    assert.notEqual(back!.angular, first!.angular);
    assert.deepEqual([again, back], [first, first]);
    assert.notDeepEqual(half!.at, first!.at);
  });
});
