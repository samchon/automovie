import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionMovementRecurring as Recurring,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRecurringForm } from "./IRecurringForm";
import { scheduleRecurring } from "./scheduleRecurring";

const act: Context.IData<Recurring.IAct> = {
  often: { type: "rate", rate: 60 },
  forms: [{
    type: "leggedPose", ground: { type: "plane", height: 0 },
    model: { type: "reference", target: "model", id: "animal" },
    table: { reference: 1, scaling: "absolute", hysteresis: 0, order: [], gaits: {},
      follow: { fore: 0, hind: 0 }, limbs: [{ effector: "a", pair: "fore", side: "left" }] },
    keys: [{ time: 7, posture: "stand" }, { time: 8, posture: "stand" }],
  }],
};
const movement: Context.IData<Recurring> = {
  type: "recurring", seed: "idle", start: 10, end: 13.5, acts: [act],
};
const ear: IRecurringForm = {
  support: false, turns: ["ear"],
  body: { start: 7, end: 8, cycles: [], instants: [], frame: () => null, rate: () => null,
    pose: () => assert.fail("Scheduling must not read a pose.") },
};
const tail: IRecurringForm = { ...ear, turns: ["tail"] };

test("contended turns serialize while another link continues on its own clock", () => {
  const tracks = scheduleRecurring({ ...movement, acts: [act, act, act] }, [[ear], [ear], [tail]], []);
  assert.ok(tracks);
  assert.deepEqual(tracks.map((track) => track.map(({ start, end }) => [start, end])),
    [[[10, 11], [12, 13]], [[11, 12]], [[10, 11], [11, 12], [12, 13]]]);
  assert.ok(tracks[2]!.every((span) => span.form === tail));
});

test("only the standing state accepts complete acts and the last state fills a fractional second", () => {
  const tracks = scheduleRecurring({ ...movement, chain: [
    { id: "stand", forms: [], stays: 0, next: { move: 4 } },
    { id: "move", forms: act.forms, stays: 0, next: { stand: 3 } },
  ] }, [[ear]], [[], [tail]]);
  assert.ok(tracks);
  assert.deepEqual(tracks.map((track) => track.map(({ start, end }) => [start, end])),
    [[[11, 12], [13, 13.5]], [[10, 11], [12, 13]]]);
});

test("seeded share draws repeat independently of other links and refuse impossible rates", () => {
  const share: Context.IData<Recurring.IAct> = { ...act, often: { type: "share", share: 0.5 } };
  const input: Context.IData<Recurring> = { ...movement, end: 150, acts: [share] };
  const alone = scheduleRecurring(input, [[ear]], []);
  const together = scheduleRecurring({ ...input, acts: [share, act] }, [[ear], [tail]], []);
  assert.ok(alone?.length && together);
  assert.deepEqual(alone[0], together[0]);
  assert.notDeepEqual(alone, scheduleRecurring({ ...input, seed: "other" }, [[ear]], []));
  assert.equal(scheduleRecurring({ ...movement,
    acts: [{ ...act, often: { type: "rate", rate: 61 } }] }, [[ear]], []), null);
});
