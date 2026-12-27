import type { IAutoMovieResolvedFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { listLines } from "../frame-reading/listLines";
import type { IPasses } from "../leg-solving/IPasses";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { bindSurfaces } from "./bindSurfaces";

test("one staging has its surfaces prepared once, and another one its own", (): void => {
  const { staging, passes } = timeStaging({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
    statements: [momentAt("start", 0), momentAt("end", 1)],
  });
  let count: number = 0;
  const prepareSurfaces: IPasses["prepareSurfaces"] = (stage) => {
    ++count;
    return passes.prepareSurfaces(stage);
  };
  const bound = bindSurfaces({ prepareSurfaces });
  const first = bound.prepareSurfaces(staging);
  assert.equal(bound.prepareSurfaces(staging), first);
  assert.equal(count, 1);

  const other = { ...staging, bodies: [] };
  assert.equal(bound.prepareSurfaces(other).bodies.length, 0);
  assert.equal(bound.prepareSurfaces(staging).bodies.length, 1);
  assert.equal(count, 3);
});

test("three projections share one set of surface lines and leave the declaration plain", (): void => {
  const floor = createBlockRig({ id: "floor", half: { x: 1, y: 0.25, z: 1 }, mass: null, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "floor", end: atMoment("end"),
    bodies: [placeBody("floor", floor, {}, true)],
    statements: [momentAt("start", 0), momentAt("end", 1)],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const transform = { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } };
  const from: IAutoMovieResolvedFrame = { type: "fixed", body: -1, link: -1, site: -1, transform };
  const projected: IAutoMovieResolvedFrame = {
    type: "derived", rule: { type: "projected", from: { type: "world" }, onto: ["floor"] },
    of: [from], bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1,
  };
  let builds: number = 0;
  let readings: number = 0;
  const bound = bindSurfaces({
    prepareSurfaces: (stage) => ({
      ...stage,
      bodies: stage.bodies.map((body) => {
        ++builds;
        const lines = listLines(body.rig);
        return { ...body, lines: () => { ++readings; return lines; } };
      }),
    }),
  });
  const plan = { ...timed, passes: { ...timed.passes, ...bound } };
  acceptStaged(frameMotion(plan, pieces, [from], 0, "right"));
  assert.equal(builds, 0);
  for (const second of [0, 0.25, 0.5]) {
    const [placed]: readonly IMoving[] = acceptStaged(frameMotion(plan, pieces, [projected], second, "right"));
    assert.equal(placed!.at.position.y, 0.25);
  }
  assert.deepEqual([builds, readings], [1, 3]);
  assert.equal("lines" in timed.staging.bodies[0]!, false);
});
