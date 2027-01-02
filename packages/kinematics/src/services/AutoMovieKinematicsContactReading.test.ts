import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playStated } from "../internal/test/playStated";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { AutoMovieKinematicsContactReading } from "./AutoMovieKinematicsContactReading";

describe("AutoMovieKinematicsContactReading (excluded mass-contact bearing)", (): void => {
  test("read and prepare return uncalculated without weighing links", (): void => {
    const { staging, schedule } = playStated({
      end: 1,
      bodies: [{ id: "crate", rig: createBlockRig({ id: "crate", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] }) }],
      statements: [],
    });
    let weighCalls = 0;
    const props: AutoMovieKinematicsContactReading.IProps = {
      staging,
      schedule,
      pieces: [],
      bodies: Int32Array.of(0),
      phase: 0,
      weigh: () => {
        ++weighCalls;
        return { masses: [] };
      },
    };
    const read = AutoMovieKinematicsContactReading.read(props);
    assert.equal(read.success, false);
    assert.deepEqual(read.value, []);
    if (!read.success) assert.equal(read.errors[0]?.kind, "uncalculated");

    const reader = AutoMovieKinematicsContactReading.prepare(props);
    const prepared = reader(0.5, "right");
    assert.equal(prepared.success, false);
    assert.deepEqual(prepared.value, []);
    if (!prepared.success) assert.equal(prepared.errors[0]?.kind, "uncalculated");
    assert.equal(weighCalls, 0);
  });
});
