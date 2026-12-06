import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { ReadPhysicalPlaybackSegment } from "./ReadPhysicalPlaybackSegment";
import { readPhysicalPlaybackFrame } from "./readPhysicalPlaybackFrame";

describe("readPhysicalPlaybackFrame", () => {
  /** A reader whose state names the frame and fraction it was asked for. */
  function echo(tag: number): ReadPhysicalPlaybackSegment {
    return (frame: number, u: number): IAutoMoviePhysicalSegmentState => ({
      position: { x: frame, y: u, z: tag },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      velocity: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    });
  }
  const bodies = new Map([
    ["a", new Map([["root", echo(1)], ["tip", echo(2)]])],
    ["b", new Map([["root", echo(3)]])],
  ]);

  it("reads a cached instant whose product rounds off its step as that step", () => {
    const frame = readPhysicalPlaybackFrame(bodies, 31 / 120, 120, 1);
    assert.equal(frame.time, 31 / 120);
    assert.deepEqual(frame.bodies.a!.root!.position, { x: 31, y: 0, z: 1 });
  });

  it("splits an off-grid time into its interval and fraction for every segment", () => {
    const frame = readPhysicalPlaybackFrame(bodies, 0.25, 10, 1);
    assert.deepEqual(Object.keys(frame.bodies), ["a", "b"]);
    assert.deepEqual(Object.keys(frame.bodies.a!), ["root", "tip"]);
    for (const [body, bone, tag] of [
      ["a", "root", 1],
      ["a", "tip", 2],
      ["b", "root", 3],
    ] as const)
      assert.deepEqual(frame.bodies[body]![bone]!.position, { x: 2, y: 0.5, z: tag });
  });

  it("reads the film's end as its last step", () => {
    const frame = readPhysicalPlaybackFrame(bodies, 0.7, 3, 0.7);
    assert.deepEqual(frame.bodies.b!.root!.position, { x: 2, y: 0, z: 3 });
  });
});
