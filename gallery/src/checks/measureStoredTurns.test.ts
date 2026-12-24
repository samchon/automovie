import assert from "node:assert/strict";
import { test } from "vitest";

import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { measureStoredTurns } from "./measureStoredTurns";

/** A joint that turns by the same degrees in every stored interval. */
const steady = (degrees: number) => (seconds: number): Record<string, number> =>
  ({ propeller: degrees * Math.round(seconds * SCENE_FPS) });

test("a joint is named from half a turn between two stored frames, whichever way it turns", () => {
  assert.deepEqual(measureStoredTurns(steady(179.5), 1), []);
  assert.deepEqual(measureStoredTurns(steady(-179.5), 1), []);
  for (const degrees of [180, -180, 360, 900]) {
    const [line, ...others] = measureStoredTurns(steady(degrees), 1);
    assert.deepEqual(others, []);
    assert.ok(line!.startsWith(`propeller turns ${degrees.toFixed(1)} degrees between stored frames 0 and 1,`), line);
    assert.ok(line!.endsWith(`in ${SCENE_FPS} of ${SCENE_FPS} intervals`), line);
  }
});

test("the line names the first interval of the joint that turns too far, and no other joint", () => {
  const lines: string[] = measureStoredTurns((seconds) => {
    const frame: number = Math.round(seconds * SCENE_FPS);
    // The wheel is left out while it stands at rest.
    return { door: 90 * Math.min(1, seconds), ...(frame < 4 ? {} : { wheel: 200 }) };
  }, 1);
  assert.equal(lines.length, 1);
  assert.match(lines[0]!, /^wheel turns 200\.0 degrees between stored frames 3 and 4, .* in 1 of /);
});
