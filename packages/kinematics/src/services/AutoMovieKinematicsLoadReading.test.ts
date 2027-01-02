import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { AutoMovieKinematicsLoadReading } from "./AutoMovieKinematicsLoadReading";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";

describe("AutoMovieKinematicsLoadReading (excluded force equilibrium)", (): void => {
  const setup = () => {
    const fixed = (body: number) => ({
      type: "fixed" as const, body, link: 0, site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const { staging, schedule } = relateBodies({
      end: 2,
      bodies: [
        { rig: GROUND_RIG, fixed: true },
        { rig: createBlockRig({ id: "weight", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] }) },
      ],
      relations: [{ id: "contact", a: fixed(0), b: fixed(1), lead: 1, from: 0.5, to: 1.5 }],
    });
    const motion = acceptStaged(AutoMovieKinematicsMotionWriting.write({
      staging, schedule, pieces: standBodies({ staging, schedule }), loose: [], events: [],
    }));
    return { staging, schedule, motion };
  };

  test("read and prepare return null outside active relations and unknown inside active relations", (): void => {
    const { staging, schedule, motion } = setup();
    const directBefore = AutoMovieKinematicsLoadReading.read({ staging, schedule, motion, second: 0.25, side: "right" });
    assert.deepEqual(directBefore, [null]);
    const directInside = AutoMovieKinematicsLoadReading.read({ staging, schedule, motion, second: 1.0, side: "right" });
    assert.equal(directInside[0]?.type, "unknown");

    const reader = AutoMovieKinematicsLoadReading.prepare({ staging, schedule, motion }, "reader");
    assert.deepEqual(reader.read(0.25, "right"), [null]);
    assert.equal(reader.read(1.0, "right")[0]?.type, "unknown");

    const occurrences = AutoMovieKinematicsLoadReading.prepare({ staging, schedule, motion }, "occurrences");
    assert.ok(occurrences.index instanceof Int32Array);
    assert.equal(occurrences.read(1.0, "right")[0]?.type, "unknown");
  });

  test("over reports missing reason on active overlap and null outside active span", (): void => {
    const { staging, schedule, motion } = setup();
    const outside = AutoMovieKinematicsLoadReading.over({
      staging, schedule, motion, relation: 0, interval: { start: 0, end: 0.25 }, most: 100,
    });
    assert.deepEqual(outside, { second: null, missing: null });

    const inside = AutoMovieKinematicsLoadReading.over({
      staging, schedule, motion, relation: 0, interval: { start: 0.5, end: 1.5 }, most: 100,
    });
    assert.equal(inside.second, null);
    assert.ok(typeof inside.missing === "string" && inside.missing.length > 0);
  });
});
