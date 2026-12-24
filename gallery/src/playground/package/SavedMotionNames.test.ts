import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MotionInventory } from "../../motions/package/MotionInventory";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundChain } from "./PlaygroundChain";
import { SavedMotionNames } from "./SavedMotionNames";

/** Every name an address could carry before the gestures took the names of their templates. */
const EARLIER = {
  gestureWave: "wave", gestureBeckon: "beckon", gestureBow: "bow", gestureStopPalm: "stopPalm",
  gestureNod: "nod", gestureChinLift: "chinLift", gestureClap: "clap", gestureRubHands: "rubHands",
  gestureCheer: "cheer", gesturePalmsUp: "palmsUp", dontKnow: "shrug", palmsTogether: "prayer",
  shakeFist: "fistPump", thumbsUp: "gestureThumbsUp", thumbsDown: "gestureThumbsDown",
  okSign: "gestureOkSign", victorySign: "gestureVictorySign", crossedFingers: "crossFingers",
  fingerSnap: "snapFingers", airQuotes: "gestureAirQuotes",
  countOne: "gesture", countTwo: "gesture", countThree: "gesture", countFour: "gesture", countFive: "gesture",
} as const;

/** One actor's saved actions. */
function solo(actions: IPlaygroundComposition.IAction[]): IPlaygroundComposition {
  return {
    version: 3, seed: "saved", mutuals: [],
    performers: [{ subject: "actor", body: "m1", x: 0, z: 0, yaw: 0, proficiency: "trained", actions }],
  };
}

describe("SavedMotionNames", () => {
  test("an earlier name plays the public template of its gesture and is no inventory name", () => {
    for (const [earlier, present] of Object.entries(EARLIER)) {
      assert.ok(!MotionInventory.templates.has(earlier), earlier);
      const resolved = SavedMotionNames.action({ name: earlier, params: {} });
      assert.equal(resolved.name, present, earlier);
      assert.ok(MotionInventory.templates.get(present)!.bind(resolved.params).success, earlier);
    }
  });

  test("a placement and tool work saved under a second name keep their inputs and instants", () => {
    for (const [earlier, present] of [["putDownPlaying", "putDown"], ["useToolPlaying", "useTool"]] as const) {
      assert.ok(!MotionInventory.templates.has(earlier), earlier);
      const saved = { params: { prop: "mug", setback: 0.05 }, until: { type: "event", event: "release" } } as const;
      assert.deepEqual(SavedMotionNames.action({ name: earlier, ...saved }), { name: present, ...saved });
    }
  });

  test("the hand, count, hold and depth of the address are kept", () => {
    const wave = SavedMotionNames.action({ name: "gestureWave", params: { hand: "left", count: 6, hold: 1 } }).params;
    assert.deepEqual(wave.sides, ["left"]);
    assert.equal((wave.repeat as { count: number }).count, 6);
    assert.equal(wave.hold, 1);
    assert.equal(SavedMotionNames.action({ name: "gestureNod", params: { count: 1 } }).params.count, 1);
    assert.equal(SavedMotionNames.action({ name: "gestureBow", params: { depth: 20 } }).params.degrees, 20);
    const three = SavedMotionNames.action({ name: "countThree", params: { hand: "left" } }).params;
    assert.equal(three.side, "left");
    assert.equal(three.shape, "count3");
  });

  test("an anchor stays, and an action saved under a present name is unchanged", () => {
    const saved = SavedMotionNames.action({ name: "gestureStopPalm", params: {}, anchor: "halt" });
    assert.equal(saved.anchor, "halt");
    const walk = { name: "walk", params: { distance: 2 }, until: { type: "event", event: "strokeStart" } } as const;
    assert.deepEqual(SavedMotionNames.action(walk), walk);
  });

  test("a saved composition plays an earlier name in its chain and in its overlays", () => {
    const resolved = SavedMotionNames.composition(solo([
      { name: "gestureStopPalm", params: { hold: 2 }, over: [{ name: "gestureNod", params: {} }] },
    ]));
    assert.deepEqual(resolved.performers[0]!.actions.map(({ name, over }) => [name, over!.map((nested) => nested.name)]), [
      ["stopPalm", ["nod"]],
    ]);
    const built = PlaygroundChain.build(resolved);
    assert.ok(built.success);
    // The track holds the palm and, over it, the nod as an action of its own.
    const [palm, nod, ...more] = built.value.get("actor")!.actions;
    assert.deepEqual([palm?.program.id, nod?.program.id, more.length], ["stopPalm", "nod", 0]);
    assert.ok(palm?.id !== undefined && palm.overlay === undefined);
    assert.equal(nod?.overlay, palm.id);
  });

  test("a saved blow strikes the same place with the same limb and ends there as it did", () => {
    const action = (name: string, params: Record<string, unknown>) => SavedMotionNames.action({ name, params }).params;
    const at = { kind: "person", subject: "b", region: "face" };
    const target = { type: "site", entity: "b", site: "face" };
    assert.deepEqual(action("closeStrike", { technique: "risingElbow", at }), {
      technique: "risingElbow", arm: "rear", target, outcome: { type: "land" },
    });
    assert.deepEqual(action("kick", { technique: "push", at, accuracy: "graze" }), {
      technique: "push", leg: "lead", target, outcome: { type: "graze" },
    });
    assert.deepEqual(action("punch", { technique: "hook", hand: "rear", at, feint: 0.4 }), {
      technique: "hook", hand: "rear", target, outcome: { type: "feint", share: 0.4 },
    });
    const shadow = action("jab", { at: { kind: "none" } });
    assert.deepEqual(shadow.outcome, { type: "extend" });
    for (const [name, params] of [["closeStrike", { technique: "risingElbow", at }], ["jab", { at: { kind: "none" } }]] as const)
      assert.ok(MotionInventory.templates.get(name)!.bind(action(name, params)).success, name);

    // A blow in its present form stays.
    const present = { name: "jab", params: { target, outcome: { type: "land" } } };
    assert.deepEqual(SavedMotionNames.action(present), present);
  });

  test("a saved blow strikes without what the present one cannot state, and keeps it by name", () => {
    const at = { kind: "person", subject: "b", region: "face" };
    const target = { type: "site", entity: "b", site: "face" };
    const turned = SavedMotionNames.action({
      name: "closeStrike", params: { technique: "risingElbow", at, spin: true, jump: false, manner: "sharp" },
    });
    assert.deepEqual(turned, {
      name: "closeStrike",
      params: { technique: "risingElbow", arm: "rear", target, outcome: { type: "land" } },
      unstated: { spin: true, manner: "sharp" },
    });
    assert.ok(MotionInventory.templates.get("closeStrike")!.bind(turned.params).success);

    // A miss by the width of the limb brushes past. A blow at nobody has nothing to miss.
    const missed = SavedMotionNames.action({ name: "jab", params: { at, accuracy: "miss" } });
    assert.deepEqual([missed.params.outcome, missed.unstated], [{ type: "graze" }, { accuracy: "miss" }]);
    const shadow = SavedMotionNames.action({ name: "jab", params: { at: { kind: "none" }, accuracy: "miss" } });
    assert.deepEqual([shadow.params.outcome, shadow.unstated], [{ type: "extend" }, undefined]);
  });

  test("an earlier instant is named anew in the action's own cut and in every cue on it", () => {
    const { actions } = SavedMotionNames.composition(solo([
      { name: "gestureCheer", params: { count: 2 }, anchor: "cheer", until: { type: "event", event: "strokeEnd" } },
      { name: "stand", params: { hold: 1 }, sync: { of: "cheer", event: "strokeStart" } },
      { name: "gestureStopPalm", params: {}, sync: { of: "cheer", event: "retract", align: "strokeStart" } },
      { name: "stand", params: { hold: 1 }, until: { type: "anchor-event", of: "cheer", event: "strokeEnd" } },
      { name: "stand", params: { hold: 1 }, sync: { of: "other", event: "strokeStart" } },
    ])).performers[0]!;
    assert.deepEqual(actions.map(({ until, sync }) => until ?? sync), [
      { type: "event", event: "pump2" },
      { of: "cheer", event: "raised" },
      { of: "cheer", event: "cheered", align: "stroke" },
      { type: "anchor-event", of: "cheer", event: "pump2" },
      { of: "other", event: "strokeStart" },
    ]);
  });

  test("an input a present name did not ask for has the value it was fixed at, and a stated one stays", () => {
    const timing = { approach: 0.4, hold: 0.8, withdraw: 0.4 };
    assert.deepEqual(SavedMotionNames.action({ name: "handOnHeart", params: timing }).params, { ...timing, side: "right" });
    const left = { name: "handOnHeart", params: { ...timing, side: "left" } };
    assert.deepEqual(SavedMotionNames.action(left), left);
    const clasp = { name: "shoulderClasp", cast: { one: "a", other: "b" }, params: timing };
    assert.deepEqual(SavedMotionNames.mutual(clasp).params, { ...timing, side: "right" });

    // Two halves of an 85 cm leg are 12 cm shorter with the knee at 61.6 degrees.
    const help = SavedMotionNames.mutual({
      name: "helpUp", cast: { helper: "a", helped: "b" }, params: { ...timing, counter: { crouchMetres: 0.12, leanDegrees: 10 } },
    }).params.counter as Record<string, number>;
    assert.deepEqual(Object.keys(help).sort(), ["kneeDegrees", "leanDegrees"]);
    assert.ok(Math.abs(help.kneeDegrees! - 61.6) < 0.1, String(help.kneeDegrees));
  });

  test("an earlier round of rock, paper, scissors is a tie of two rocks at the saved seconds", () => {
    const cast = { one: "a", other: "b" };
    const saved = {
      name: "rockPaperScissors", cast,
      params: { approach: 0.4, hold: 1.5, withdraw: 0.35, strokes: [{}, {}] },
    };
    const { params } = SavedMotionNames.mutual(saved);
    const rock = { side: "right", sign: "rock" };
    assert.deepEqual(params.players, { one: rock, other: rock });
    const seconds = params.seconds as Record<string, number>;
    assert.equal(params.pumps, 3);
    assert.deepEqual([seconds.raise, seconds.down, seconds.up, seconds.withdraw], [0.4, 0.25, 0.25, 0.35]);
    assert.ok(!("strokes" in params));

    const parts = PlaygroundChain.parts(SavedMotionNames.mutual(saved), []);
    assert.ok(parts.success);
    assert.deepEqual(parts.value.map(({ subject }) => subject), ["a", "b"]);

    const present = { name: "rockPaperScissors", cast, params };
    assert.equal(SavedMotionNames.mutual(present), present);

    // A round saved with one length for a whole pump keeps it.
    const { down: _, up: __, ...rest } = seconds;
    const whole = SavedMotionNames.mutual({ ...present, params: { ...params, seconds: { ...rest, pump: 0.6 } } }).params.seconds;
    assert.deepEqual(whole, { ...rest, down: 0.3, up: 0.3 });
  });
});
