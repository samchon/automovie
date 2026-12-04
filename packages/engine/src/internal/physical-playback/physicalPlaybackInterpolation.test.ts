import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalImpulseEvent,
  IAutoMoviePhysicalSegmentState,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { prepareCompletedPhysicalPlaybackBreaks } from "./prepareCompletedPhysicalPlaybackBreaks";
import { prepareLivePhysicalPlaybackBreaks } from "./prepareLivePhysicalPlaybackBreaks";
import { preparePhysicalPlaybackSegment } from "./preparePhysicalPlaybackSegment";
import { readPhysicalPlaybackStep } from "./readPhysicalPlaybackStep";

describe("physical playback interpolation", () => {
  it("recognizes an exact cached instant whose multiplication rounds away from its step", () => {
    const saved = 31 / 120;
    assert.notEqual(saved * 120, 31);
    assert.equal(readPhysicalPlaybackStep(saved, 120, 1), 31);
    assert.equal(readPhysicalPlaybackStep(31.5 / 120, 120, 1), 31.5);
    assert.equal(readPhysicalPlaybackStep(0.26, 120, 0.26), 31);
  });

  it("owns live and completed breaks at the right body, bone and step boundaries", () => {
    const contacts: IAutoMovieContactReceipt[] = [receipt(0.2, 0.3)];
    const impulses: IAutoMoviePhysicalImpulseEvent[] = [
      { body: "box", time: 0.3 },
    ];
    const live = prepareLivePhysicalPlaybackBreaks(contacts, impulses, 10);
    const completed = prepareCompletedPhysicalPlaybackBreaks(
      contacts,
      impulses,
      10,
    );

    for (const [body, bone, expected] of [
      ["ball", "root", [false, true, true, false, false]],
      ["ball", "tip", [false, false, false, false, false]],
      ["floor", "floor", [false, true, true, false, false]],
      ["box", "side", [false, false, false, true, false]],
    ] as const) {
      const steps = [0, 1, 2, 3, 4];
      assert.deepEqual(steps.map((step) => live(step)(body, bone)), expected);
      assert.deepEqual(steps.map(completed(body, bone)), expected);
    }

    contacts.push(receipt(0.5, 0.5));
    assert.equal(live(4)("ball", "root"), true);
    assert.equal(completed("ball", "root")(4), false);
  });

  it("uses the known Hermite midpoint and detaches held and cached records", () => {
    const a: IAutoMoviePhysicalSegmentState = {
      position: { x: 0, y: 0, z: -0 },
      velocity: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    };
    const b: IAutoMoviePhysicalSegmentState = {
      ...a,
      position: { x: 4, y: 0, z: -0 },
      velocity: { x: 8, y: 0, z: 0 },
    };
    const prepare = preparePhysicalPlaybackSegment(1);
    const cubic = prepare(a, b, false);
    assert.equal(cubic(0.5).position.x, 1);
    assert.equal(cubic(0.5).velocity.x, 4);
    assert.equal(prepare(a, b, true)(0.5).position.x, 2);
    for (const value of [cubic(0), prepare(a, a, false)(0.5)]) {
      assert.deepEqual(value, a);
      assert.notEqual(value.position, a.position);
      assert.ok(Object.is(value.position.z, -0));
    }
  });
});

function receipt(start: number, end: number): IAutoMovieContactReceipt {
  return {
    id: "ball-floor",
    source: "solver",
    start,
    end,
    a: { body: "ball", bone: "root", shape: "ball", material: "solid" },
    b: { body: "floor", bone: "floor", shape: "floor", material: "floor" },
    point: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    impulse: 0,
    separation: 0,
    compression: 0,
    samples: [],
  };
}
