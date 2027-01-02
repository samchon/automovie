import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { layTouches } from "./layTouches";

test("layTouches is a pure-animator no-op that preserves staging and leg unchanged", (): void => {
  const rig = createBlockRig({ id: "piece", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "sticks", end: atMoment("end"),
    bodies: [placeBody("one", rig), placeBody("other", rig)],
    statements: [
      momentAt("begin", 0), momentAt("end", 3),
      { type: "meeting", id: "law", during: spanOf(atMoment("begin")), law: { type: "stick" }, a: { bodies: ["one"] }, b: { bodies: ["other"] } },
    ],
  });
  const meeting: string = addressKey(timed.staging.statements.find(({ statement }) => statement.type === "meeting")!.address);
  const on = (body: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN });
  const touchAt = (second: number, until: number | null) => ({ meeting, moment: null, second, until, a: on(0), b: on(1) });
  const inputLeg = { second: 1.5, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [] };
  const { staging, leg } = acceptStaged(layTouches({
    passes: timed.passes, staging: timed.staging, reads: timed.reads,
    leg: inputLeg,
    touches: [touchAt(0.5, 1), touchAt(1.25, 2)],
  }));
  assert.equal(staging.moments.length, timed.staging.moments.length);
  assert.deepEqual([...leg.passed], []);
});
