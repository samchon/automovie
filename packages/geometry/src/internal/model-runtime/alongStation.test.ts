import { vclose } from "@automovie/config";
import type {
  IAutoMovieModelShapePath,
  IAutoMovieModelShapeStrut,
  IAutoMovieModelShapeTube,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindPartPayload } from "../part-model/bindPartPayload";
import { rotateVector } from "../rotation/quaternion";
import { alongStation } from "./alongStation";

const x = { x: 1, y: 0, z: 0 };
const y = { x: 0, y: 1, z: 0 };
const z = { x: 0, y: 0, z: 1 };

test("a station cycles its axes with the bound span and keeps the declared width direction", () => {
  for (const k of [1, 2, -1]) {
    const shape = bindPartPayload<IAutoMovieModelShapeStrut>({
      type: "strut", section: { width: 0.2, depth: 0.1, across: z },
      from: { part: null }, to: { part: null, offset: { x: { dimension: "run" }, y: 4 * k, z: 0 } },
    }, { run: 3 * k }, { run: "m" });
    const sign: number = Math.sign(k);
    const expected: IAutoMovieVector3[] = [
      { x: sign * 0.6, y: sign * 0.8, z: 0 }, z, { x: sign * 0.8, y: -sign * 0.6, z: 0 },
    ];
    for (const [i, axis] of (["tangent", "normal", "binormal"] as const).entries()) {
      const station = alongStation(shape, { type: "along", fraction: 0.25, axis });
      assert.deepEqual(station.translation, { x: 0.75 * k, y: k, z: 0 });
      assert.ok(vclose(rotateVector(station.rotation, y), expected[i]!, 1e-13));
      assert.ok(vclose(rotateVector(station.rotation, x), expected[(i + 1) % 3]!, 1e-13));
    }
  }
});

test("the outgoing segment decides a corner and one path table serves all its stations", () => {
  for (const run of [1, 2, 4]) {
    let reads: number = 0;
    const path: IAutoMovieModelShapePath = {
      type: "path", radius: 0.1,
      get points() {
        ++reads;
        return [{ x: 0, y: 0, z: 0 }, { x: run, y: 0, z: 0 }, { x: run, y: 3 * run, z: 0 }];
      },
    };
    const scope = {};
    const first = alongStation(path, { type: "along", fraction: 0 }, scope);
    assert.ok(vclose(rotateVector(first.rotation, x), z, 1e-13));
    for (const fraction of [0.25, 1, 0.5]) {
      const at = alongStation(path, { type: "along", fraction }, scope);
      assert.deepEqual(at.translation, { x: run, y: (4 * fraction - 1) * run, z: 0 });
      assert.ok(vclose(rotateVector(at.rotation, y), y, 1e-13));
    }
    assert.equal(reads, 1);
  }
});

test("tube stations use extreme heights and reject out-of-range shares before reading the shape", () => {
  const tube: IAutoMovieModelShapeTube = {
    type: "tube", stations: [{ y: -2, outer: 1 }, { y: 1, outer: 2 }, { y: 6, outer: 1 }],
  };
  const at = alongStation(tube, { type: "along", fraction: 0.5 });
  assert.deepEqual(at.translation, { x: 0, y: 2, z: 0 });
  for (const fraction of [-Number.MIN_VALUE, 1 + Number.EPSILON, NaN])
    assert.throws(() => alongStation(tube, { type: "along", fraction }), /fraction/);
  assert.throws(() => alongStation({ type: "sphere", radius: 1 }, { type: "along", fraction: 0 }), /strut/);
});
