import assert from "node:assert/strict";
import { test } from "vitest";

import { viewPieces } from "../motion-measuring/viewPieces";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { writeCurves } from "./writeCurves";

test("a motion tells the free fall of its staging", (): void => {
  const rig = createBlockRig({ id: "block", half: { x: 1, y: 1, z: 1 }, mass: null, sites: [] });
  const { staging: { staging, ...rest }, schedule, motion } = playStated({
    end: 1, statements: [], bodies: [{ rig, id: "block", fixed: true }],
  });
  for (const gravity of [{ x: 0, y: -9.80665, z: 0 }, { x: 0.3, y: 0, z: 1.62 }, { x: 0, y: 0, z: 0 }]) {
    const stated = { ...rest, staging: { ...staging, gravity } };
    const { motion: written } = writeCurves({
      staging: stated, schedule, pieces: viewPieces(stated, motion), loose: [], events: [],
    }, (finding) => assert.fail(finding.reason));
    assert.deepEqual(written.gravity, gravity);
  }
});

test("the first start of each body is read once even in reverse order", (): void => {
  for (const count of [8, 16]) {
    const rig = createBlockRig({ id: "block", half: { x: 1, y: 1, z: 1 }, mass: null, sites: [] });
    const { staging, schedule, motion } = playStated({
      end: 2, statements: [], bodies: Array.from({ length: count }, (_, i) => ({ rig, id: `block${i}`, fixed: true })),
    });
    let visits = 0;
    const starts = staging.bodies.map((_, index) => ({
      get body() {
        ++visits;
        return index;
      },
      root: { ...TRIAL_ORIGIN, position: { x: index, y: 0, z: 0 } },
      values: new Float64Array(),
    })).reverse();
    const result = writeCurves({
      staging, schedule, pieces: viewPieces(staging, motion), loose: [], events: [],
      starts: [...starts, { body: 1, root: TRIAL_ORIGIN, values: new Float64Array() }],
    }, (finding) => assert.fail(finding.reason));
    assert.equal(visits, count);
    assert.deepEqual(result.motion.bodies.map(({ start }) => start?.root.position.x), [...staging.bodies.keys()]);
  }
});
