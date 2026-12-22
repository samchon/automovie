import type { IAutoMovieMotionHumanMeeting, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHold } from "./IHold";
import { prepareHandover } from "./prepareHandover";

type Give = Extract<IHumanAction.Part, { type: "custodyGive" }>["props"];
type Receive = Extract<IHumanAction.Part, { type: "custodyReceive" }>["props"];

const meeting: IAutoMovieMotionHumanMeeting.IShared = { frames: {}, width: 0, dwell: 0 };
const hold: IHold = { index: 0, prop: "box", performer: "a", grips: [], paths: [], requiredUntil: 0 };
const stages: NonNullable<Give["stages"]> = [{ type: "goal", start: "end", goal: {
  effector: { type: "hand", side: "right" }, target: { type: "root" },
} }];
function row(performer: string): Reader.IAction {
  return {
    performer, action: "pass", program: "pass", occurrence: { root: "pass", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: ["start", "contact", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
  };
}

function prepare(give: Partial<Give>, receive: Partial<Receive>) {
  return prepareHandover({
    row: row("a"), times: new Map([["contact", 1], ["release", 2]]), arms: [], rigs: new Map(),
    props: { declarations: [], sites: new Map() }, base: () => undefined, moving: () => false,
    resolve: () => assert.fail("a refused handover resolves no place"),
  }, { type: "custodyGive", props: { prop: "box", side: "right", meeting, ...give } }, row("b"),
  { type: "custodyReceive", props: { prop: "box", side: "right", meeting, ...receive } }, hold, [], () => {}, 3);
}

test("a handover refuses by name the stages and the attitude that no law plays", () => {
  for (const [field, give, receive] of [
    ["stages", { stages }, {}],
    ["stages", { outcome: "decline" }, { outcome: "decline", stages }],
    ["orientation", { orientation: "upright" }, {}],
  ] as const) {
    const refused = prepare(give, receive);
    assert.ok(!refused.success);
    assert.deepEqual([refused.errors[0]!.kind, refused.errors[0]!.value], ["service", field]);
  }
  // Without them the handover goes on to its hold.
  const plain = prepare({}, { stages });
  assert.ok(!plain.success && plain.errors[0]!.kind === "reference");
});
