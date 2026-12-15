import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Target } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/Target";
import { prepareAcross } from "./prepareAcross";

describe("prepareAcross", () => {
  // The placed segment only passes through to the target.
  const mine = {} as IAutoMovieMotionHumanColliders.IPlaced;
  // A target that reads fixed depths and writes fixed room per probe.
  function target(depths: readonly number[], room: readonly number[]): Target {
    return (
      probes: readonly IAutoMovieVector3[],
      _a: IAutoMovieMotionHumanColliders.IPlaced,
      into?: Float64Array,
    ): Float64Array => {
      assert.equal(into?.length, probes.length);
      into!.set(room);
      return Float64Array.from(depths);
    };
  }
  const probes: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
  ];

  test("reuses the pair's buffers without corrupting a nested reading", () => {
    const read: ReturnType<typeof prepareAcross> = prepareAcross(probes);
    let lastRoom: Float64Array | undefined;
    let lastDepths: Float64Array | undefined;
    const outer: Target = (_, _a, room, depths): Float64Array => {
      assert.ok(room && depths);
      if (lastRoom !== undefined) {
        assert.equal(room, lastRoom);
        assert.equal(depths, lastDepths);
      }
      lastRoom = room;
      lastDepths = depths;
      room.fill(0.2);
      depths.fill(0.3);
      const nested = read(mine, (_p, _b, innerRoom, innerDepths): Float64Array => {
        assert.ok(innerRoom && innerDepths);
        innerRoom.fill(-0.1);
        return innerDepths.fill(0);
      });
      assert.deepEqual(nested, { depth: 0, base: 0.1 });
      return depths;
    };
    assert.deepEqual(read(mine, outer), { depth: 0.3, base: -0.2 });
    assert.deepEqual(read(mine, outer), { depth: 0.3, base: -0.2 });
  });

  test("reads the deepest probe and the largest depth its room allows", () => {
    assert.deepEqual(
      prepareAcross(probes)(mine, target([0.1, 0.3, 0], [0.5, 0.2, 0.4])),
      { depth: 0.3, base: -0.2 },
    );
  });

  test("reads no depth for probes all outside, and their least room as base", () => {
    assert.deepEqual(
      prepareAcross(probes)(mine, target([-0.2, -0.1, -0.4], [1, 1, 1])),
      { depth: 0, base: 0.1 },
    );
  });

  test("reads an unbounded base over no probes", () => {
    assert.deepEqual(prepareAcross([])(mine, target([], [])), {
      depth: 0,
      base: Infinity,
    });
  });
});
