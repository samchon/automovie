import assert from "node:assert/strict";
import { test } from "vitest";

import { createDrive } from "../test/trial/createDrive";
import { withTimed } from "../test/trial/withTimed";
import { weighRig } from "./weighRig";
import { weighUnknowns } from "./weighUnknowns";

test("a rig is weighed once with the seconds, and the same whoever weighs it", (): void => {
  withTimed(createDrive([]), ({ staging, weights }): void => {
    assert.ok(weights !== undefined);
    const part = { unknowns: staging.bodies.map((_, body) => ({ body, root: true, coordinates: new Int32Array(0) })) };
    const weigh = (known: Parameters<typeof weighUnknowns>[0]["weights"]) =>
      weighUnknowns({ staging, part, stated: () => true, bases: [], ...(known && { weights: known }) }).costs;
    assert.deepEqual(weigh(weights), weigh(undefined));
    for (const { rig } of staging.bodies) assert.deepEqual(weights.get(rig), weighRig(rig));
    const { rig } = staging.bodies[0]!;
    const other = { turn: 5, shift: 7, coordinates: new Float64Array(rig.coordinates.length) };
    assert.deepEqual([...weigh(new Map([[rig, other]])).slice(0, 6)], [7, 7, 7, 5, 5, 5]);
  });
});
