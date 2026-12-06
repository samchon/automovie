import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { IAutoMovieHumanF1Frames } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanF1FramesSegments } from "./humanF1FramesSegments";

describe("humanF1FramesSegments", () => {
  const segments: IAutoMovieHumanF1Frames.ISegment[] = humanF1FramesSegments();

  test("lists every segment once, each parent before its children", () => {
    const seen: Set<string> = new Set();
    for (const segment of segments) {
      assert.equal(seen.has(segment.name), false, segment.name);
      if (segment.parent === null) assert.equal(seen.size, 0, segment.name);
      else assert.ok(seen.has(segment.parent), `${segment.name} before ${segment.parent}`);
      seen.add(segment.name);
    }
    // Trunk, head features, breast, three arm segments, 4 x 3 phalanges, 3 thumb bones, three leg segments and 5 x 2 toe bones.
    assert.equal(segments.length, 3 + 4 + 1 + 3 + 12 + 3 + 3 + 10);
  });

  test("gives every segment a right-handed orthonormal frame", () => {
    for (const { name, frame } of segments) {
      const [x, y, z] = frame.axes;
      for (const axis of [x, y, z]) assert.ok(Math.abs(AutoMovieEngineSolidVector.dot(axis, axis) - 1) <= 1e-9, name);
      for (const dot of [AutoMovieEngineSolidVector.dot(x, y), AutoMovieEngineSolidVector.dot(y, z), AutoMovieEngineSolidVector.dot(z, x)])
        assert.ok(Math.abs(dot) <= 1e-9, name);
      assert.ok(AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.cross(x, y), z) > 1 - 1e-9, name);
    }
  });

  test("keeps the trunk and head frames parallel to the figure's, the pelvis on the midline", () => {
    for (const name of ["pelvis", "thorax", "head"]) {
      const segment: IAutoMovieHumanF1Frames.ISegment | undefined = segments.find((s: IAutoMovieHumanF1Frames.ISegment): boolean => s.name === name);
      assert.ok(segment !== undefined, name);
      assert.deepEqual(segment.frame.axes, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], name);
    }
    assert.equal(segments[0]?.name, "pelvis");
    assert.equal(segments[0]?.frame.origin[2], 0);
  });

  test("runs each phalanx's Y from its distal joint toward its proximal joint", () => {
    const byName: Map<string, IAutoMovieHumanF1Frames.ISegment> = new Map(
      segments.map((s: IAutoMovieHumanF1Frames.ISegment): [string, IAutoMovieHumanF1Frames.ISegment] => [s.name, s]),
    );
    for (const finger of ["index", "middle", "ring", "pinky"]) {
      const proximal: IAutoMovieHumanF1Frames.ISegment = get(byName, finger + ".proximal");
      const middle: IAutoMovieHumanF1Frames.ISegment = get(byName, finger + ".middle");
      // The middle phalanx starts at the proximal one's distal joint.
      const along = AutoMovieEngineSolidVector.sub(proximal.frame.origin, middle.frame.origin);
      assert.ok(AutoMovieEngineSolidVector.dot(proximal.frame.axes[1], along) > 0, finger);
      assert.equal(middle.parent, finger + ".proximal");
    }
  });
});

function get<T>(map: ReadonlyMap<string, T>, key: string): T {
  const value: T | undefined = map.get(key);
  assert.ok(value !== undefined, key);
  return value;
}
