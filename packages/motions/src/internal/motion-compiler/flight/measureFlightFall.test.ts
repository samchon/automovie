import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { measureFlightFall } from "./measureFlightFall";

const HEIGHT: number = 20;

describe("measureFlightFall", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  function measure(props: Omit<IAutoMovieMotionHumanFlight.IFall<string>, "start" | "end">) {
    return measureFlightFall(
      motionActionContext(body, {}, { at: { x: 0, y: HEIGHT, z: 0 } }),
      { start: "exit", end: "land", ...props },
      "fall",
    );
  }

  test("times a drag-free drop by the free-fall law from the soles", () => {
    const timed = measure({});
    assert.ok(timed.success);
    // The soles of the standing entry rest on its placement, so the sole
    // drops the placement height; a few millimetres move the time by
    // well under a frame.
    const expected: number = Math.sqrt((2 * HEIGHT) / AutoMovieCoreGravity.STANDARD);
    assert.ok(Math.abs(timed.value.seconds - expected) < 1e-3, `${timed.value.seconds} s`);
    assert.deepEqual(timed.value.events, [{ name: "touchdown", time: timed.value.seconds }]);
  });

  test("lands sooner when thrown down and later when thrown up", () => {
    const still = measure({});
    const down = measure({ velocity: { x: 1, y: -3, z: 0 } });
    const up = measure({ velocity: { x: 0, y: 3, z: 0 } });
    assert.ok(still.success && down.success && up.success);
    assert.ok(down.value.seconds < still.value.seconds);
    assert.ok(up.value.seconds > still.value.seconds);
  });

  test("opens, fills and touches down in that order under a canopy", () => {
    const timed = measure({
      drag: 0.5,
      // Two metres of fall before it opens leave room to fill above the landing.
      canopy: { height: 18, drag: 20, inflation: 1.5 },
    });
    assert.ok(timed.success);
    const names: string[] = timed.value.events.map((event) => event.name);
    assert.deepEqual(names, ["opened", "inflated", "touchdown"]);
    const times: number[] = timed.value.events.map((event) => event.time);
    assert.ok(times[0]! < times[1]! && times[1]! < times[2]!, times.join(" "));
    assert.equal(times[2], timed.value.seconds);
    assert.ok(Math.abs(times[1]! - times[0]! - 1.5) < 1e-9);
    // Drag only ever slows the fall.
    const free = measure({});
    assert.ok(free.success);
    assert.ok(timed.value.seconds > free.value.seconds);
  });

  test("refuses a fall a line stops", () => {
    const timed = measure({ line: { slack: 5 } });
    assert.ok(!timed.success);
    assert.equal(timed.errors[0]!.axis, "fall.line");
  });
});
