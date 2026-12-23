import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MotionInventory } from "../../motions/package/MotionInventory";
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

describe("SavedMotionNames", () => {
  test("an earlier name plays the public template of its gesture and is no inventory name", () => {
    for (const [earlier, present] of Object.entries(EARLIER)) {
      assert.ok(!MotionInventory.templates.has(earlier), earlier);
      const resolved = SavedMotionNames.action({ name: earlier, params: {} });
      assert.equal(resolved.name, present, earlier);
      assert.ok(MotionInventory.templates.get(present)!.bind(resolved.params).success, earlier);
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

  test("the anchor and the overlays stay, and a present action comes back as it is", () => {
    const over = [{ name: "gestureNod", params: {} }];
    const saved = SavedMotionNames.action({ name: "gestureStopPalm", params: {}, anchor: "halt", over });
    assert.equal(saved.anchor, "halt");
    assert.equal(saved.over, over);
    const walk = { name: "walk", params: { distance: 2 } };
    assert.equal(SavedMotionNames.action(walk), walk);
  });

  test("a saved chain resolves an earlier name in the performance and in its overlays", () => {
    const built = PlaygroundChain.build({
      version: 3, seed: "saved", mutuals: [],
      performers: [{
        subject: "actor", body: "m1", x: 0, z: 0, yaw: 0, proficiency: "trained",
        actions: [{ name: "gestureStopPalm", params: { hold: 2 }, over: [{ name: "gestureNod", params: {} }] }],
      }],
    });
    assert.ok(built.success);
    assert.equal(built.value.get("actor")?.actions.length, 1);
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
    assert.deepEqual([seconds.raise, seconds.pump, seconds.withdraw], [0.4, 0.5, 0.35]);
    assert.ok(!("strokes" in params));

    const parts = PlaygroundChain.parts(saved, []);
    assert.ok(parts.success);
    assert.deepEqual(parts.value.map(({ subject }) => subject), ["a", "b"]);

    const present = { name: "rockPaperScissors", cast, params };
    assert.equal(SavedMotionNames.mutual(present), present);
  });
});
