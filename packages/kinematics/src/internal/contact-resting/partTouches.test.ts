import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsTouchFinding } from "../../services/AutoMovieKinematicsTouchFinding";
import { addressKey } from "../staging-reading/addressKey";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { appendTouches } from "./appendTouches";

test.each([8, 16])("checking %i previous contacts reads each laid relation at most once", (count) => {
  const rig = createBlockRig({ id: "block", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "adhesion", end: atMoment("end"),
    bodies: [placeBody("a", rig), placeBody("b", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 2),
      { type: "meeting", id: "sticks", during: spanOf(atMoment("begin")),
        a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "stick", breaks: 1 } },
    ],
  });
  const meeting = addressKey(timed.staging.statements.find(({ statement }) => statement.type === "meeting")!.address);
  const frame = (body: number, x: number): IAutoMovieResolvedFrameFixed => ({
    type: "fixed", body, link: 0, site: -1, transform: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } },
  });
  const touches = Array.from({ length: count }, (_, i) => ({
    meeting, moment: null, second: 0, until: null, a: frame(0, i / count), b: frame(1, i / count),
  }));
  const laid = appendTouches(timed.staging, touches);
  assert.equal(laid.touches.length, count);
  const { motion } = playStated({ end: 2, bodies: [{ id: "a", rig }, { id: "b", rig, fixed: true }], statements: [] });
  const check = (until: number | null) => {
    let reads = 0;
    let writes = 0;
    let addresses = 0;
    const found = AutoMovieKinematicsTouchFinding.find({
      ...timed, staging: laid.staging, requests: [],
      touches: laid.touches.map((one) => ({ ...one, get a() { ++reads; return one.a; } })).reverse(),
    }, {
      pieces: [], measured: [], counts: new Map(), begin: 1,
      touches: touches.map((touch) => ({ ...touch, until })),
      ends: () => { throw new Error("No new encounters"); },
      // A compiled motion can lack the requested relations. Each address is inspected once.
      write: () => {
        ++writes;
        return {
          ...motion,
          relations: touches.map(({ a, b }, index) => ({
            a, b, lead: -1, interval: { start: 0, end: 2 },
            get statement() { ++addresses; return { path: ["other", String(index)], passes: [] }; },
          })),
        };
      },
    });
    assert.deepEqual(found, { next: null, open: [], fresh: [] });
    return [reads, writes, addresses];
  };
  assert.deepEqual([check(null), check(0.5), check(null)], [[count, 1, count], [0, 0, 0], [count, 1, count]]);
});
