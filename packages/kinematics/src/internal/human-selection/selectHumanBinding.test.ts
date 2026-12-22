import type {
  IAutoMovieMotionHumanAgainst,
  IAutoMovieMotionHumanChance as Chance,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionOccurrence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "./IHumanSelection";
import { prepareHumanDraw } from "./prepareHumanDraw";
import { prepareHumanSelection } from "./prepareHumanSelection";
import { selectHumanBinding } from "./selectHumanBinding";

type Binding = NonNullable<Parameters<typeof selectHumanBinding>[0]>;
const occurrence: IAutoMovieMotionOccurrence = { root: "line", path: ["order", "fire"], iterations: [0, 0] };
const discharge: Binding = { decisive: "launch", timing: { phases: [{ name: "launch", length: 1 }] },
  groups: { action: [{ type: "cue", props: { entity: "crew", name: "fire", time: "launch" } }] } };
const misfire: Binding = { decisive: "misfire", timing: { phases: [{ name: "misfire", length: 2 }] } };
const rate: Chance.IRate = { type: "rate", key: "misfire", rate: 0.5,
  source: { type: "derived", formula: "one faulty round in two", from: [] } };

function digest(value: unknown): string {
  return "sha256:" + createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function entry(options: Partial<Omit<IHumanSelection, "hands">> = {}): IHumanSelection {
  return prepareHumanSelection({
    performer: "actor", action: "ready", occurrence, start: 0, previous: [],
    performers: [{ id: "actor", seed: "take" }, { id: "peer", profile: {
      proficiency: { type: "level", level: "trained" }, dominance: { hand: "left" },
    } }],
    props: [{ id: "blade", held: { subject: "peer", side: "right", site: "hilt" } }],
    against: () => assert.fail("An unused action was placed."),
    draw: prepareHumanDraw(digest), ...options,
  });
}

function alternative(when: Chance): Binding {
  return { ...discharge, instead: { when, play: misfire } };
}

test("a shared volley replaces exactly the drawn clocks and suppresses the shot independently of visit order", () => {
  const among: string[] = ["Ada", "Bea", "Cal", "Dan", "Eve"];
  const when: Chance.IDrawn = { type: "drawn", seed: "line", key: "misfire", among, count: 2 };
  function volley(order: readonly string[]): string[] {
    let draws: number = 0;
    const draw = prepareHumanDraw((value) => { ++draws; return digest(value); });
    const selected: Set<string> = new Set();
    for (const performer of order) {
      const result = selectHumanBinding(alternative({ ...when, among: [...among] }), entry({
        performer, performers: among.map((id) => ({ id })), draw, action: performer,
      }));
      assert.ok(result.success);
      if (result.value?.decisive === "misfire") {
        assert.equal(result.value.timing, misfire.timing);
        assert.equal(result.value.groups, undefined);
        selected.add(performer);
      } else assert.deepEqual(result.value, discharge);
    }
    assert.equal(draws, 2);
    return [...selected].sort();
  }
  const selected = volley([...among, ...among]);
  assert.equal(selected.length, 2);
  assert.deepEqual(volley([...among].reverse()), selected);
  for (const invalid of [{ count: -1 }, { count: 1.5 }, { count: 6 }, { among: ["Ada", "Ada"] }])
    assert.equal(selectHumanBinding(alternative({ ...when, ...invalid }), entry()).success, false);
});

test("trials follow the nested occurrence and seed, without touching the rejected branch", () => {
  const keys: string[] = [];
  const draw = prepareHumanDraw((key) => { keys.push(digest(key)); return keys.at(-1)!; });
  const first = selectHumanBinding(alternative(rate), entry({ draw }));
  selectHumanBinding(alternative(rate), entry({ draw, occurrence: { ...occurrence, iterations: [0, 1] } }));
  selectHumanBinding(alternative(rate), entry({ draw, performers: [{ id: "actor", seed: "next" }] }));
  const again = selectHumanBinding(alternative(rate), entry({ draw, start: 20 }));
  assert.ok(first.success);
  assert.equal(new Set(keys).size, 3);
  assert.equal(keys[0], keys[3]);
  assert.deepEqual(first, again);
  const unseeded = entry({ performers: [{ id: "actor" }] });
  assert.equal(selectHumanBinding(alternative(rate), unseeded).success, false);
  for (const p of [-1, 2]) assert.equal(selectHumanBinding(alternative({ ...rate, rate: p }), entry()).success, false);
  assert.deepEqual(selectHumanBinding(alternative({ ...rate, rate: 0 }), unseeded).value, discharge);
  const chosen = selectHumanBinding({
    get groups(): never { return assert.fail("The discharge was prepared."); },
    instead: { when: { ...rate, rate: 1 }, play: misfire },
  }, unseeded);
  assert.equal(chosen.value, misfire);
});

test("the acting hand selects the whole binding before the chosen alternative", () => {
  function pick(by: IAutoMovieMotionHumanSideRule): Binding | null | undefined {
    return selectHumanBinding({ sided: { by, left: alternative({ ...rate, rate: 1 }), right: discharge } }, entry()).value;
  }
  assert.equal(pick({ type: "dominant", limb: "hand" }), discharge);
  assert.equal(pick({ type: "dominant", of: "peer", limb: "foot" }), misfire);
  assert.equal(pick({ type: "dominant", of: "peer", limb: "hand", other: true }), discharge);
  assert.equal(pick({ type: "holder", of: "peer", prop: "blade", other: true }), misfire);
  assert.equal(pick({ type: "holder", prop: "blade" }), null);
});

test("a mirrored binding takes the branch whose image the acting hand plays", () => {
  function pick(by: IAutoMovieMotionHumanSideRule, right: Binding = discharge): Binding | null | undefined {
    return selectHumanBinding({ mirror: true, sided: { by, left: misfire, right } }, entry()).value;
  }
  // A right-handed actor plays the right branch. Its image plays it with the left hand.
  assert.deepEqual(pick({ type: "dominant", limb: "hand" }), { ...discharge, mirror: true });
  // The blade stays in the right hand, which plays the image of the left branch.
  assert.deepEqual(pick({ type: "holder", of: "peer", prop: "blade" }), { ...misfire, mirror: true });
  assert.deepEqual(pick({ type: "dominant", limb: "hand" }, { ...discharge, mirror: true }), discharge);
});

test("only a retained strike at the named performer supplies a struck region or blade permission", () => {
  const against = { performer: "peer", action: "attack" };
  function attack(site: string, taken?: true, end: number = 2): IHumanAction {
    return { row: {
      ...against, occurrence, program: "fence", role: null, overlay: null, entry: 0,
      entryBase: null, exitBase: null, requested: undefined, interval: { start: 0, end },
      defaults: [], variations: [], events: [], decisive: 1,
      instants: [{ name: "start", filmSecond: 0 }, { name: "stop", filmSecond: 1 }],
    }, parts: [
      { type: "custodyTool", props: { prop: "blade", from: "hilt", tip: "point" } },
      { type: "strike", props: { start: "start", time: "stop", limb: "rightArm", speed: 2,
        follow: 0, taken, outcome: { type: "land" }, effector: { type: "held", prop: "blade", site: "point" },
        target: { type: "site", entity: "actor", site } } },
    ] };
  }
  function pick(when: IAutoMovieMotionHumanAgainst, ...rows: IHumanAction[]) {
    return selectHumanBinding({ against: { when, match: misfire, otherwise: discharge } },
      entry({ against: () => rows }));
  }
  const blade = attack("cheekLeft", true);
  assert.equal(pick({ type: "wields", against }, blade).value, misfire);
  assert.equal(pick({ type: "takes", against }, blade).value, misfire);
  assert.equal(pick({ type: "takes", against }, attack("face")).value, discharge);
  assert.equal(pick({ type: "takes", against }, blade, blade).success, false);
  assert.equal(pick({ type: "wields", against }).success, false);
  assert.equal(pick({ type: "strikes", against, region: "head" }, blade).value, misfire);
  const median: IAutoMovieMotionHumanAgainst = { type: "strikes", against, region: "median" };
  assert.equal(pick(median, blade).value, discharge);
  assert.equal(pick(median, attack("sternum")).value, misfire);
  assert.equal(pick(median, attack("sternum", undefined, 0.5)).success, false);
});

test("toward selects the entered lateral side of a resolved target and refuses centered targets", () => {
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const selection = entry({
    entry: () => origin,
    station: (id, site) => id === "car" && site === "leftSeat"
      ? { position: { x: 0.6, y: 0.5, z: 0 }, rotation: origin.rotation }
      : id === "car" && site === "rightSeat"
      ? { position: { x: -0.6, y: 0.5, z: 0 }, rotation: origin.rotation }
      : id === "car" && site === "center"
      ? { position: { x: 0, y: 0.5, z: 1 }, rotation: origin.rotation }
      : undefined,
  });
  function pick(by: IAutoMovieMotionHumanSideRule) {
    return selectHumanBinding({ sided: { by, left: misfire, right: discharge } }, selection);
  }
  assert.equal(pick({ type: "toward", target: { type: "site", entity: "car", site: "leftSeat" } }).value, misfire);
  assert.equal(pick({ type: "toward", target: { type: "site", entity: "car", site: "leftSeat" }, other: true }).value, discharge);
  assert.equal(pick({ type: "toward", target: { type: "site", entity: "car", site: "rightSeat" } }).value, discharge);
  assert.equal(pick({ type: "toward", target: { type: "site", entity: "car", site: "center" } }).success, false);
  assert.equal(pick({ type: "toward", target: { type: "site", entity: "car", site: "missing" } }).success, false);
});
