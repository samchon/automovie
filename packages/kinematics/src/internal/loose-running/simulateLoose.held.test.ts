import assert from "node:assert/strict";
import { test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import { layRuns } from "../piece-joining/layRuns";
import { layBase } from "../root-carrying/layBase";
import { linkFrame } from "../staging-reporting/linkFrame";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { ILooseRequest } from "./ILooseRequest";
import { simulateLoose } from "./simulateLoose";

test("a simulated bearer carries its load even without an underlying track", () => {
  const half = { x: 0.025, y: 0.025, z: 0.025 };
  const place = { ...TRIAL_ORIGIN, position: { x: 0.125, y: 0, z: 0 } };
  const velocity = { linear: { x: 0.25, y: 0, z: 0 }, angular: TRIAL_ORIGIN.position };
  const load = createBlockRig({ id: "load", half, mass: 1, sites: [] });
  const bearer = createBlockRig({
    id: "bearer", half, mass: 2, sites: [{ id: "cradle", frame: place }],
  });
  withTimed({
    ...TRIAL_SETTING, id: "carried", gravity: TRIAL_ORIGIN.position, end: atMoment("end"),
    bodies: [
      placeBody("load", load, { place, velocity }),
      placeBody("bearer", bearer, { velocity }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 0.5),
      {
        type: "relation", id: "hold", meet: "frames", during: spanOf(atMoment("begin")),
        a: onBody("load"), b: onBody("bearer", "cradle"), lead: 0,
      },
    ],
  }, (timed) => {
    const { from, to } = timed.staging.bodies[0]!;
    const request: ILooseRequest = {
      from, to, leaders: new Int32Array(0), readers: new Int32Array(0),
      members: [0, 1].map((body) => ({ from, to, part: { body, link: null, loose: null } })),
    };
    const base = layBase(timed);
    assert.ok(base.success, JSON.stringify(base));
    const all = base.value.pieces;
    const hold = timed.staging.statements.findIndex((one) => one.address.path.at(-1) === "hold");
    assert.ok(hold >= 0);
    for (const pieces of [all, all.filter((one) => one.body === 0), []]) {
      const run = simulateLoose(timed, { pieces }, request, 0.5, null);
      assert.ok(run.success, run.success ? "" : JSON.stringify(run.errors));
      assert.equal(run.value.pieces.find((one) => one.body === 0)?.holder, hold);
      assert.equal(run.value.pieces.find((one) => one.body === 1)?.holder, -1);
      const played = layRuns(all, [run.value]);
      for (const side of ["left", "right"] as const) {
        const sample = frameMotion(timed, played, [linkFrame(0, 0), linkFrame(1, 0)], 0.25, side);
        assert.ok(sample.success, JSON.stringify(sample));
        for (const [i, offset] of [0.125, 0].entries()) {
          const { at, velocity: speed } = sample.value[i]!;
          near(at.position.x, offset + 0.0625, 1e-9, "world position");
          near(speed.linear.x, 0.25, 1e-9, "world speed");
        }
      }
    }
  });
});
