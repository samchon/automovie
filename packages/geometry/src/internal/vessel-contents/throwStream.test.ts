import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { streamSegments } from "./streamSegments";

test("chord selection distinguishes adjacent tolerances and the finite station budget", () => {
  const props = {
    from: { x: 0, y: 0, z: 0 }, velocity: { x: 1, y: 0, z: 0 },
    gravity: { x: 0, y: -2, z: 0 }, flow: 1, falls: 1,
  };
  const limit: number = powerOfTwo(-10);
  for (const [tolerance, count] of [
    [limit - powerOfTwo(-63), 17], [limit, 16], [limit + powerOfTwo(-62), 16],
    [powerOfTwo(-22), 1024], [powerOfTwo(-24), 2048],
  ] as const) {
    const stations = AutoMovieGeometryVesselContents.stream({ ...props, chordError: tolerance });
    assert.equal(stations.length, count + 1);
    const first = stations[1]!.place;
    const midpoint: number = first.x / 2;
    const sagitta: number = -midpoint * midpoint - first.y / 2;
    assert.ok(sagitta <= tolerance);
    assert.ok(1 / (4 * (count - 1) * (count - 1)) > tolerance);
  }
  // `n` chords miss this fall by 1 / (4 n^2), so 2^22 of them reach 2^-46. The next smaller error is refused.
  const finest: number = powerOfTwo(-46);
  assert.equal(streamSegments(1, 0, 0, 0, -2, 0, 1, finest, 1 / 1024, 1024, 4194304).count, 4194304);
  assert.throws(
    () => AutoMovieGeometryVesselContents.stream({ ...props, chordError: finest - powerOfTwo(-99) }),
    RangeError,
  );
  const tiny = AutoMovieGeometryVesselContents.stream({ ...props, falls: Number.MIN_VALUE });
  assert.equal(tiny.length, 17);
  assert.equal(tiny[16]!.place.y, -Number.MIN_VALUE);
});

test("an upward stream retains its endpoint and apex at and above the chord budget", () => {
  for (const speed of [4095 / 64, 64, powerOfTwo(30), powerOfTwo(512)]) {
    const stations = AutoMovieGeometryVesselContents.stream({
      from: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: speed, z: 0 },
      gravity: { x: 0, y: -2, z: 0 }, flow: 1, falls: 1,
    });
    assert.equal(stations.length, 1025);
    assert.equal(stations[0]!.place.y, 0);
    assert.equal(stations[1024]!.place.y, -1);
    if (speed === 4095 / 64) assert.equal(stations[512]!.place.y, 1023.5);
    if (speed === powerOfTwo(512)) assert.equal(stations[512]!.place.y, powerOfTwo(1022));
  }
  const far: number = 1.5 * powerOfTwo(1023);
  const stations = AutoMovieGeometryVesselContents.stream({
    from: { x: 0, y: 0, z: 0 }, velocity: { x: 1, y: 0, z: 0 },
    gravity: { x: 0, y: -far, z: 0 }, flow: 1, falls: far,
  });
  assert.equal(stations[16]!.place.x, Math.SQRT2);
  assert.equal(stations[16]!.place.y, -far);
  assert.ok(Math.abs(stations[16]!.radius * Math.sqrt(far) -
    1 / Math.sqrt(Math.PI * Math.SQRT2)) <= 2 * Number.EPSILON);
  const diagonal = AutoMovieGeometryVesselContents.stream({
    from: { x: 0, y: 0, z: 0 },
    velocity: { x: powerOfTwo(30), y: powerOfTwo(30), z: 0 },
    gravity: { x: -1, y: -1, z: 0 }, flow: 1, falls: 1,
  });
  const end = diagonal[diagonal.length - 1]!.place;
  assert.ok(Math.abs(end.x + Math.SQRT1_2) <= Number.EPSILON);
  assert.ok(Math.abs(end.y + Math.SQRT1_2) <= Number.EPSILON);
  assert.equal(end.z, 0);
});

test("stream keeps a finite fall when downward launch speed dominates acceleration", () => {
  for (const speed of [1099511627776, 1e200]) {
    const stations = AutoMovieGeometryVesselContents.stream({
      from: { x: 0, y: 0, z: 0 }, velocity: { x: speed, y: -speed, z: 0 },
      gravity: { x: 0, y: -2, z: 0 }, flow: 1, falls: 1,
    });
    assert.equal(stations.length, 2);
    assert.ok(Math.abs(stations[1]!.place.x - 1) <= Number.EPSILON);
    assert.ok(Math.abs(stations[1]!.place.y + 1) <= Number.EPSILON);
    assert.equal(stations[1]!.place.z, 0);
    assert.ok(Math.abs(Math.PI * stations[1]!.radius * stations[1]!.radius * speed * Math.SQRT2 - 1) < 1e-14);
  }
});

test("stream samples from rest at the chord limit with constant input reads", () => {
  for (const pull of [1e-200, 2, 1e200])
    for (const n of [16, 32]) {
      let reads: number = 0;
      const stations = AutoMovieGeometryVesselContents.stream({
        from: { x: 0, get y() { ++reads; return 2; }, z: 0 },
        velocity: { x: 0, get y() { ++reads; return 0; }, z: 0 },
        gravity: { x: 0, get y() { ++reads; return -pull; }, z: 0 },
        flow: 1, falls: 1, chordError: 1 / (4 * n * n), maxRadius: 0.1,
      });
      assert.equal(stations.length, n + 1);
      assert.equal(stations[0]!.radius, 0.1);
      assert.equal(stations[n / 2]!.place.y, 1.75);
      assert.equal(stations[n]!.place.y, 1);
      assert.equal(reads, 3);
    }
});
