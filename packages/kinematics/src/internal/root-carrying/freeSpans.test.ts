import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { weighLinks } from "../tree-sweep/weighLinks";
import { freeSpans } from "./freeSpans";

test("only a movable root with mass needs the phase plan for a release", () => {
  const block: IAutoMovieRig = createBlockRig({
    id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [],
  });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING,
    id: "release",
    end: atMoment("3"),
    bodies: [placeBody("post", block, {}, true), placeBody("load", block)],
    statements: [
      ...[0, 1, 2, 3].map((second) => momentAt(String(second), second)),
      {
        type: "relation", id: "held", meet: "frames", a: onBody("post"), b: onBody("load"),
        during: spanOf(atMoment("0"), atMoment("3")),
      },
      { type: "release", id: "falls", body: "load", during: spanOf(atMoment("1"), atMoment("2")) },
    ],
  });
  let weighed: number = 0;
  let failure: Error | undefined;
  const weighRig: typeof weighLinks = (rig) => {
    ++weighed;
    if (failure) throw failure;
    return weighLinks(rig);
  };
  let plans: number = 0;
  const read = (bodies: ITimed["staging"]["bodies"]): ReturnType<typeof freeSpans> =>
    freeSpans({
      ...timed,
      staging: { ...timed.staging, bodies },
      passes: { ...timed.passes, weighRig },
      rolling: {
        ...timed.rolling,
        get led(): ITimed["rolling"]["led"] {
          ++plans;
          return timed.rolling.led;
        },
      },
    });
  const post: ITimed["staging"]["bodies"][number] = timed.staging.bodies[0]!;
  const load: ITimed["staging"]["bodies"][number] = timed.staging.bodies[1]!;
  assert.deepEqual(read([post, { ...load, fixed: true }]), []);
  assert.equal(weighed, 0);
  assert.deepEqual(read([post, { ...load, rig: { ...load.rig, mass: 0 } }]), []);
  assert.equal(weighed, 1);
  assert.equal(plans, 0);
  const { seconds } = timed.schedule;
  assert.deepEqual(read([post, load]).map(({ part, from, to }) =>
    [part.body, seconds[from], seconds[to]]), [[1, 1, 2]]);
  assert.equal(weighed, 2);
  assert.equal(plans, 1);
  failure = new Error("weighing failed");
  assert.throws(() => read([post, load]), failure);
  assert.equal(plans, 1);
});
