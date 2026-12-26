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
});
