import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openContext } from "../clearance-measuring/openContext";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { viewPieces } from "../motion-measuring/viewPieces";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import type { IAskedLimit } from "./IAskedLimit";
import { answerSources } from "./answerSources";
import { coordinateLimits } from "./coordinateLimits";

const SECONDS: number = 2;

/** A door that opens to 90 degrees, at no more than 100 degrees a second and 200 degrees a second squared. */
function createDoor(): IAutoMovieRig {
  const base: IAutoMovieRig = createBlockRig({ id: "frame", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
  return {
    ...base, links: [...base.links, { id: "leaf", mass: null, solids: [] }],
    joints: [{
      id: "hinge", parent: "frameBody", child: "leaf", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{
        id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: 0, most: 90 }, speed: 100, acceleration: 200,
      }] },
    }],
  };
}

/** A door whose angle is a cubic of time. */
function open(angle: readonly number[]): IMeasureContext {
  const { motion, schedule, staging } = playStated({
    end: SECONDS, statements: [], bodies: [{ id: "door", rig: createDoor(), fixed: true, values: { hinge: angle } }],
  });
  return openContext({ staging, schedule, pieces: viewPieces(staging, motion) });
}

/** Whether a limit holds when the whole motion is read for it. */
const holds = ({ any, ask, direction }: IAskedLimit): boolean =>
  answerSources(direction, ask({ start: 0, end: SECONDS }), any, { start: 0, end: SECONDS }, "right", 0.001).every(({ outcome }) => outcome.type === "met");

const nameOf = ({ field, limit: { value } }: IAskedLimit): string => `${field} ${value}`;

describe("The limits of a coordinate", (): void => {
  test.each([
    // An eased way to 80 degrees has its greatest speed of 60 in the middle and an acceleration of 120 at both ends.
    { name: "an eased way within all of them", angle: [0, 0, 60, -20], broken: [] },
    // It turns back at 100 degrees after a second, between two ends that both lie at 0.
    { name: "a way that is too wide only between its knots", angle: [0, 200, -100, 0], broken: ["range 90", "speed 100"] },
    { name: "an eased way that ends at 100 degrees and is never too fast", angle: [0, 0, 75, -25], broken: ["range 90"] },
    { name: "a way that ends below the range", angle: [10, -10, 0, 0], broken: ["range 0"] },
  ])("$name needs a reading only where its bound is not kept", ({ angle, broken }): void => {
    const limits: readonly IAskedLimit[] = coordinateLimits(open(angle), 0);
    assert.deepEqual(limits.map(nameOf).sort(), ["acceleration 200", "range 0", "range 90", "speed 100"]);
    assert.deepEqual(limits.filter((one) => !one.kept).map(nameOf).sort(), broken);
    // The bound of one cubic is its extreme, so it says the same as the reading.
    for (const one of limits) assert.equal(holds(one), one.kept, nameOf(one));
  });

  test.each([-1, 1])("the report uses the phase time allowance for rates of sign %i", (sign) => {
    // Stretching two seconds by one millisecond divides a speed by
    // 1.0005 and an acceleration by 1.0005 times 1.0005.
    for (const [field, limit, edge] of [["speed", 100, 100.05], ["acceleration", 200, 200.20005]] as const)
      for (const rate of [limit + 1e-7, edge - 0.0001, edge, edge + 0.0001]) {
        const angle = field === "speed" ? [0, sign * rate, 0, 0] : [0, 0, sign * rate / 2, 0];
        const bound = coordinateLimits(open(angle), 0).find((one) => one.field === field)!;
        assert.equal(bound.kept, false);
        assert.equal(holds(bound), rate <= edge, JSON.stringify({ field, rate, sign }));
      }
  });

  test.each([
    {
      // From rest to rest over 11 degrees in 1.2 ms: 1.5 * 11 / 0.0012 in the middle and 6 * 11 / 0.0012^2 at the ends.
      name: "a hinge that jumps", end: 0.0012, value: [0, 0, 33 / 0.0012 ** 2, -22 / 0.0012 ** 3],
      motion: { motion: "turn", range: { least: 0, most: 90 }, speed: 720, acceleration: 7200 } as const,
      passed: { "speed 720": 13750 - 720, "acceleration 7200": 45833333.333 - 7200 },
    },
    {
      // It turns back 2 mm behind its end and is there for 1.2 ms.
      name: "a slide that touches its end too deep", end: 0.004, value: [1.002 - 5556 * 0.002 ** 2, 2 * 5556 * 0.002, -5556, 0],
      motion: { motion: "slide", range: { least: 0, most: 1 } } as const,
      passed: { "range 1": 0.002 },
    },
  ])("$name misses a limit that it passes for no longer than two tolerances of time", ({ end, motion, passed, value }): void => {
    const door: IAutoMovieRig = createDoor();
    const rig: IAutoMovieRig = {
      ...door, joints: door.joints!.map((joint) => ({
        ...joint, motion: { type: "axes", axes: [{ id: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, ...motion }] },
      })),
    };
    const played = playStated({ end, statements: [], bodies: [{ id: "door", rig, fixed: true, values: { hinge: value } }] });
    const limits: readonly IAskedLimit[] = coordinateLimits(openContext({ ...played, pieces: viewPieces(played.staging, played.motion) }), 0);
    const told = limits.flatMap((limit) => {
      const { any, ask, direction } = limit;
      return answerSources(direction, ask({ start: 0, end }), any, { start: 0, end }, "right", 0.001, true)
        .filter(({ outcome }) => outcome.type !== "met").map((answer) => ({ name: nameOf(limit), answer }));
    });
    assert.deepEqual([...new Set(told.map(({ answer: { outcome } }) => outcome.type))], ["nearest"], JSON.stringify(told));
    assert.deepEqual([...new Set(told.map(({ name }) => name))].sort(), Object.keys(passed).sort());
    for (const [name, most] of Object.entries(passed)) {
      const sizes: readonly number[] = told.filter((one) => one.name === name).map(({ answer: { outcome } }) => (outcome.type === "nearest" ? outcome.remains.value : 0));
      assert.ok(Math.abs(Math.max(...sizes) - most) <= 0.001 * most, `${name}: ${sizes.join()} instead of ${most}`);
    }
    for (const { answer: { interval, worst } } of told) assert.ok(interval.start <= worst! && worst! <= interval.end && interval.end - interval.start < end);
  });
});
