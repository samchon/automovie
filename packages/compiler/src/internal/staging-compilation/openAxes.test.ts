import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { turnBy } from "../test/trial/turnBy";
import { openAxes } from "./openAxes";

describe("Which axes of the world a frame leaves free", (): void => {
  test("a frame along the world hands on its own axes, also in another order", (): void => {
    assert.deepEqual(openAxes(turnBy("y", 0), [true, false, false]), [true, false, false]);
    assert.deepEqual(openAxes(turnBy("y", 90), [true, false, false]), [false, false, true]);
    assert.deepEqual(openAxes(turnBy("x", -90), [false, true, false]), [false, false, true]);
  });

  test("a plane or the whole space is free however the frame is turned in it", (): void => {
    assert.deepEqual(openAxes(turnBy("y", 37), [true, false, true]), [true, false, true]);
    assert.deepEqual(openAxes(turnBy("y", 37), [false, true, false]), [false, true, false]);
    assert.deepEqual(openAxes(turnBy("z", 37), [true, true, true]), [true, true, true]);
    assert.deepEqual(openAxes(turnBy("z", 37), [false, false, false]), [false, false, false]);
  });

  test("a direction aslant to the world is told by none of its axes", (): void => {
    assert.equal(openAxes(turnBy("y", 37), [true, false, false]), null);
    assert.equal(openAxes(turnBy("x", 1), [true, true, false]), null);
  });
});
