import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { prepareSlerp } from "./prepareSlerp";

const about = (half: number): IAutoMovieQuaternion =>
  ({ x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) });

/** Half angle about +Z of a rotation. */
const read = ({ z, w }: IAutoMovieQuaternion): number => Math.atan2(z, w);

test("keeps one speed on the shorter arc, however near its ends are", () => {
  for (const half of [1e-9, 0.03, 0.7, 1.5])
    for (const sign of [1, -1]) {
      const { z, w }: IAutoMovieQuaternion = about(half);
      const arc = AutoMovieGeometryQuaternion.prepareArc(about(0), { x: 0, y: 0, z: sign * z, w: sign * w });
      for (const ratio of [0, 0.25, 0.5, 1])
        assert.ok(Math.abs(read(arc(ratio)) - ratio * half) <= 4 * Number.EPSILON);
    }
  // The chord between the same ends of the second arc has another speed.
  assert.ok(Math.abs(read(prepareSlerp(about(0), about(0.03))(0.25)) - 0.0075) > 1e-8);
});

test("equal ends rest", () => {
  const start: IAutoMovieQuaternion = about(0.4);
  const rest: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareArc(start, about(0.4))(0.5);
  assert.deepEqual(rest, start);
  assert.notEqual(rest, start);
});

test("snapshots endpoints once and isolates caller mutations", () => {
  let reads: number = 0;
  let ax: number = 0;
  let ay: number = 0;
  let az: number = 0;
  let aw: number = 1;
  const a: IAutoMovieQuaternion = {
    get x(): number { ++reads; return ax; },
    get y(): number { ++reads; return ay; },
    get z(): number { ++reads; return az; },
    get w(): number { ++reads; return aw; },
  };
  const b: IAutoMovieQuaternion = about(0.5);
  const arc = AutoMovieGeometryQuaternion.prepareArc(a, b);
  assert.equal(reads, 4);
  ax = 99;
  const mid: IAutoMovieQuaternion = arc(0.5);
  assert.equal(reads, 4);
  assert.ok(Math.abs(read(mid) - 0.25) <= 4 * Number.EPSILON);
});
