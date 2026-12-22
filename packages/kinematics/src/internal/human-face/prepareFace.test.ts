import { nclose } from "@automovie/config";
import type {
  AutoMovieFacialControlChannel,
  AutoMovieViseme,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanPartExpression,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISpokenLine } from "../human-speech/ISpokenLine";
import type { IFaceSource } from "./IFaceSource";
import { prepareFace } from "./prepareFace";

type Props = IAutoMovieMotionHumanPartExpression["props"];

const interval = { start: 0, end: 10 };

/** An action from its first instant to its last, or to an earlier cut. */
function shown(
  action: string,
  instants: Readonly<Record<string, number>>,
  props: Props,
  cut: number = Math.max(...Object.values(instants)),
): IFaceSource.IExpression {
  const row: Reader.IAction = {
    performer: "a", action, program: action, role: null, overlay: null,
    occurrence: { root: action, path: [action], iterations: [] },
    entry: 0, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
    interval: { start: 0, end: cut }, decisive: null, requested: undefined,
    instants: Object.entries(instants).map(([name, filmSecond]) => ({ name, filmSecond })), events: [],
  };
  return { row, index: 0, part: { type: "expression", props } };
}

function recipe(channels: IAutoMovieExpressionRecipe["channels"]): IAutoMovieExpressionRecipe {
  return { name: "test", bases: [], channels };
}

/** An expression that rises over one second and falls over one, two seconds apart. */
function visit(
  action: string,
  from: number,
  channels: IAutoMovieExpressionRecipe["channels"],
  rest: Omit<Props, "face"> = {},
  cut?: number,
): IFaceSource.IExpression {
  return shown(action, { onset: from, hold: from + 1, offset: from + 3, end: from + 4 }, {
    ...rest,
    face: { type: "envelope", onset: "onset", hold: "hold", offset: "offset", end: "end", target: recipe(channels) },
  }, cut);
}

function bind(
  expressions: readonly IFaceSource.IExpression[],
  mix?: IFaceSource["mix"],
  tensions: readonly IFaceSource.ITension[] = [],
): (second: number, channel: AutoMovieFacialControlChannel) => number {
  const face = prepareFace({ performer: "a", mix, expressions, eyes: [], speech: [], cadences: [], tensions, led: [] }, interval);
  if (!face.success) assert.fail(JSON.stringify(face.errors));
  return (second, channel) => weigh(face.value(second), channel);
}

function weigh({ expression }: Pick<IAutoMovieMotionSample, "expression">, channel: AutoMovieFacialControlChannel): number {
  return expression!.blendshapes!.find((item) => item.channel === channel)!.weight;
}

/** A line of equal visemes, `seconds` each, from a film second. */
function spoken(
  visemes: readonly AutoMovieViseme[],
  start: number,
  seconds: number,
  own: Partial<ISpokenLine["speech"]> = {},
): ISpokenLine {
  return { performer: "a", start, end: start + visemes.length * seconds, path: ["speech", 0], speech: {
    line: "line", fps: 100, words: [], phrases: [], ...own,
    ranges: visemes.map((viseme, i) =>
      ({ viseme, startFrame: 7 + i * seconds * 100, endFrame: 7 + (i + 1) * seconds * 100 })),
  } };
}

function speak(
  speech: readonly ISpokenLine[],
  expressions: readonly IFaceSource.IExpression[] = [],
  mix?: IFaceSource["mix"],
  cadences: readonly IFaceSource.ICadence[] = [],
  tensions: readonly IFaceSource.ITension[] = [],
): (second: number) => Omit<IAutoMovieMotionSample, "pose"> {
  const face = prepareFace({ performer: "a", mix, expressions, eyes: [], speech, cadences, tensions, led: [] }, interval);
  if (!face.success) assert.fail(JSON.stringify(face.errors));
  return face.value;
}

function refused(
  expressions: readonly IFaceSource.IExpression[],
  speech: readonly ISpokenLine[] = [],
): { producer: string; kind: string } {
  const face = prepareFace({ performer: "a", expressions, eyes: [], speech, cadences: [], tensions: [], led: [] }, interval);
  if (face.success) assert.fail("The face was admitted.");
  const { producer, kind } = face.errors[0]!;
  return { producer, kind };
}

describe("prepareFace", () => {
  test("shows an envelope on minimum-jerk ramps and keeps the listed channels at rest outside it", () => {
    const read = bind([visit("smile", 2, { mouthSmileLeft: 0.8, jawOpen: 0.2 })]);
    assert.equal(read(0, "mouthSmileLeft"), 0);
    assert.ok(nclose(read(2.5, "mouthSmileLeft"), 0.4));
    assert.equal(read(4, "mouthSmileLeft"), 0.8);
    assert.equal(read(4, "jawOpen"), 0.2);
    assert.equal(read(6, "mouthSmileLeft"), 0);
    // The weight leaves rest without speed.
    assert.ok(read(2.001, "mouthSmileLeft") < 1e-8);
  });

  test("passes from one expression to another in channels, without a step", () => {
    const read = bind([shown("turn", { a: 1, b: 2, c: 4, d: 5 }, { face: { type: "keys", keys: [
      { time: "a", target: { name: "happy", bases: [{ type: "preset", preset: "happy", weight: 1 }], channels: {} }, weight: 0 },
      { time: "b", target: { name: "happy", bases: [{ type: "preset", preset: "happy", weight: 1 }], channels: {} }, weight: 1 },
      { time: "c", target: { name: "surprised", bases: [{ type: "preset", preset: "surprised", weight: 1 }], channels: {} }, weight: 1 },
      { time: "d", target: { name: "surprised", bases: [{ type: "preset", preset: "surprised", weight: 1 }], channels: {} }, weight: 0 },
    ] } })]);
    let smile: number = read(2, "mouthSmileLeft");
    let brow: number = read(2, "browInnerUp");
    assert.equal(smile, 1);
    assert.equal(brow, 0);
    for (let i = 1; i <= 200; ++i) {
      const t: number = 2 + i / 100;
      assert.ok(read(t, "mouthSmileLeft") <= smile && read(t, "browInnerUp") >= brow);
      assert.ok(smile - read(t, "mouthSmileLeft") < 0.01 && read(t, "browInnerUp") - brow < 0.01);
      smile = read(t, "mouthSmileLeft");
      brow = read(t, "browInnerUp");
    }
    assert.equal(smile, 0);
    assert.equal(brow, 1);
  });

  test("stacks the tiers: a beat over the base, a trace by the policy, an override over all", () => {
    const base = shown("mood", { start: 0, end: 10 }, {
      priority: "base",
      face: { type: "envelope", onset: "start", hold: "start", offset: "end", end: "end",
        target: recipe({ mouthFrownLeft: 0.5, jawOpen: 0.5, browInnerUp: 0.4 }) },
    });
    const beat = visit("smile", 1, { mouthFrownLeft: 0 });
    const trace = visit("leak", 1, { browInnerUp: 0.5 }, { priority: "micro" });
    const over = visit("mask", 5, { jawOpen: 0.1 }, { priority: "override" });
    const read = bind([over, trace, beat, base],
      { speechMouthAuthority: 1, emotionCarryThrough: 0, blendMode: "additive" });
    // The base stands from the first instant of the film to its last.
    assert.equal(read(0, "mouthFrownLeft"), 0.5);
    assert.equal(read(10, "mouthFrownLeft"), 0.5);
    assert.equal(read(3, "mouthFrownLeft"), 0);
    assert.ok(nclose(read(3, "browInnerUp"), 0.7));
    assert.equal(read(3, "jawOpen"), 0.5);
    assert.ok(nclose(read(7, "jawOpen"), 0.1));
    // Without a policy the trace cannot meet the base.
    assert.deepEqual(refused([base, trace]), { producer: "motion.face", kind: "parameter" });
  });

  test("scales the sides and leaves the masked regions to others", () => {
    const read = bind([visit("wince", 0, { eyeSquintLeft: 0.6, eyeSquintRight: 0.6, jawOpen: 0.3 },
      { asymmetry: { left: 0, right: -0.5 }, mask: ["eyes"] })]);
    assert.ok(nclose(read(2, "eyeSquintLeft"), 0.6));
    assert.ok(nclose(read(2, "eyeSquintRight"), 0.3));
    assert.throws(() => read(2, "jawOpen"));
  });

  test("releases a cut expression over its own last ramp, and lets the next one take over", () => {
    const cut = visit("smile", 1, { jawOpen: 0.8 }, {}, 3);
    const next = visit("gasp", 3, { jawOpen: 1 });
    const alone = bind([cut]);
    assert.ok(nclose(alone(3, "jawOpen"), 0.8));
    assert.ok(nclose(alone(3.5, "jawOpen"), 0.4));
    assert.equal(alone(4, "jawOpen"), 0);
    const both = bind([cut, next]);
    for (let t = 3; t <= 4; t += 0.05) assert.ok(both(t, "jawOpen") >= alone(t, "jawOpen") && both(t, "jawOpen") <= 1);
    // The same two uncut expressions claim one channel at once.
    assert.deepEqual(refused([visit("smile", 1, { jawOpen: 0.8 }), next]), { producer: "motion.face", kind: "conflict" });
    // A cut before the onset leaves nothing to show.
    assert.equal(bind([visit("late", 5, { jawOpen: 1 }, {}, 4), next])(4.5, "jawOpen"), 1);
  });

  test("closes the lid over a wide eye", () => {
    const read = bind([
      visit("wide", 0, { eyeWideLeft: 1 }),
      visit("close", 0, { eyeBlinkLeft: 1 }),
    ]);
    assert.equal(read(2, "eyeBlinkLeft"), 1);
    assert.equal(read(2, "eyeWideLeft"), 0);
  });

  test("blinks over the expression and not while the actions close the eyes", () => {
    const eyes: readonly IFaceSource.IEyes[] = [{ index: 0, start: 0, end: 10, rate: 60, coupled: false, doubled: 0, held: 0 }];
    const face = prepareFace({ performer: "a", seed: 3, eyes, speech: [], cadences: [], tensions: [], led: [], expressions: [
      visit("wide", 0, { eyeWideLeft: 1 }), visit("sleep", 5, { eyeBlinkLeft: 1, eyeBlinkRight: 0.75 }),
    ] }, interval);
    assert.ok(face.success);
    let closed: number = 0;
    for (let i = 0; i <= 1000; ++i) {
      const weights: ReadonlyMap<AutoMovieFacialControlChannel, number> =
        new Map(face.value(i / 100).expression!.blendshapes!.map(({ channel, weight }) => [channel, weight]));
      closed = Math.max(closed, i < 500 ? weights.get("eyeBlinkRight")! : 0);
      assert.ok(weights.get("eyeWideLeft")! <= 1 - weights.get("eyeBlinkLeft")!);
      // The more open eye of the sleeper stays where the action holds it.
      if (i >= 600 && i <= 800) assert.equal(weights.get("eyeBlinkRight"), 0.75);
    }
    assert.ok(closed > 0.9);
  });

  test("lets a line take the lower face from an expression as the policy says, and lips close", () => {
    const smile = visit("smile", 0, { mouthSmileLeft: 1, mouthUpperUpLeft: 0.8, browInnerUp: 0.6 });
    const line = spoken(["aa", "PP", "aa"], 1.5, 0.3);
    const read = speak([line], [smile], { speechMouthAuthority: 1, emotionCarryThrough: 0.4, blendMode: "max" });
    const vowel = read(1.65);
    assert.ok(vowel.visemes!.aa! > 0.8);
    assert.ok(nclose(Object.values(vowel.visemes!).reduce((sum, weight) => sum + weight, 0), 1));
    // The smile keeps the two fifths it may carry, and the brows keep everything.
    assert.ok(nclose(weigh(vowel, "mouthSmileLeft"), 1 - (1 - vowel.visemes!.sil!) * 0.6));
    assert.equal(weigh(vowel, "browInnerUp"), 0.6);
    const closed = read(1.95);
    assert.ok(closed.visemes!.PP! > 0.95 && weigh(closed, "mouthUpperUpLeft") < 0.02 && weigh(closed, "mouthSmileLeft") > 0.35);
    // A line begins and ends without a step on the lips.
    let before = read(1);
    for (let i = 1; i <= 2000; ++i) {
      const now = read(1 + i / 1000);
      assert.ok(Math.abs(weigh(now, "mouthSmileLeft") - weigh(before, "mouthSmileLeft")) < 0.02);
      assert.ok(Math.abs(now.visemes!.aa! - before.visemes!.aa!) < 0.04);
      before = now;
    }
    assert.ok(read(3).visemes!.sil! > 0.999);
    assert.deepEqual(refused([smile], [line]), { producer: "motion.face", kind: "parameter" });
    // Brows alone meet no line, and neither does a smile that has gone.
    speak([line], [visit("brows", 0, { browInnerUp: 1 }), visit("late", 5, { mouthSmileLeft: 1 })]);
  });

  test("gives the mouth to an expression over every tier as far as it shows", () => {
    const read = speak([spoken(["aa"], 1, 4)], [visit("scream", 1, { jawOpen: 0.9 }, { priority: "override" })]);
    // A drawn-out vowel holds the mouth open, and half of it is still speech half way into the scream.
    assert.ok(read(1.5).visemes!.aa! > 0.4 && read(1.5).visemes!.aa! < 0.6);
    assert.equal(read(3).visemes!.aa, 0);
    assert.equal(weigh(read(3), "jawOpen"), 0.9);
  });

  test("keeps closed lips closed in a mumble and opens the jaw for a louder voice", () => {
    const full = speak([spoken(["aa", "PP", "aa"], 1, 0.3)]);
    const mumble = speak([spoken(["aa", "PP", "aa"], 1, 0.3, { articulation: 0.4 })]);
    assert.ok(nclose(mumble(1.15).visemes!.aa!, 0.4 * full(1.15).visemes!.aa!));
    assert.equal(mumble(1.45).visemes!.PP, full(1.45).visemes!.PP);
    assert.equal(full(1.15).voiceEffort, 1);
    assert.ok(nclose(speak([spoken(["aa"], 1, 1, { volume: 10 })])(1.5).voiceEffort!, 6.06 / 4.86, 1e-12));
    assert.ok(speak([spoken(["aa"], 1, 1, { volume: -10 })])(1.5).voiceEffort! < 1);
  });

  test("closes the mouth through a pause, at a cut and between two lines", () => {
    const paused = speak([spoken(["aa", "sil", "aa"], 1, 1)]);
    // Silence holds the whole pause, not its middle alone.
    assert.ok(paused(2.2).visemes!.sil! > 0.95 && paused(2.8).visemes!.sil! > 0.95);
    const cut = speak([{ ...spoken(["aa", "O"], 1, 1), end: 1.5 }]);
    assert.ok(cut(1.25).visemes!.aa! > 0.8 && cut(1.8).visemes!.sil! > 0.95 && cut(1.8).visemes!.O === undefined);
    const pair = speak([spoken(["aa"], 1, 0.2), { ...spoken(["O"], 1.2, 0.2), path: ["speech", 1] }]);
    for (let i = 0; i <= 600; ++i) {
      const { visemes } = pair(1 + i / 1000);
      assert.ok(nclose(Object.values(visemes!).reduce((sum, weight) => sum + weight, 0), 1));
    }
  });

  test("raises the brows to an accent as far as the expression leaves them free, and only inside the window", () => {
    // The accent lies half a second into the line, at half of the greatest strength the second time.
    const line = spoken(["aa"], 2, 2, { words: [
      { text: "one", startFrame: 7, endFrame: 107, stress: { frame: 57, strength: 1 } },
      { text: "two", startFrame: 107, endFrame: 207, stress: { frame: 157, strength: 0.5 } },
    ] });
    const cadence: IFaceSource.ICadence = { start: 0, end: 10, fade: 0, brow: 0.3, waiting: 0 };
    const plain = speak([line], [], undefined, [cadence]);
    for (const brow of ["browInnerUp", "browOuterUpLeft", "browOuterUpRight"] as const) {
      assert.equal(weigh(plain(2.25), brow), 0);
      assert.ok(nclose(weigh(plain(2.5), brow), 0.3) && nclose(weigh(plain(3.5), brow), 0.15));
      assert.ok(Math.abs(weigh(plain(2.9), brow)) < 1e-9);
    }
    const frown = speak([line], [visit("frown", 0, { browInnerUp: 0.6, browDownLeft: 1, browDownRight: 0.5 })], undefined, [cadence]);
    assert.ok(nclose(weigh(frown(2.5), "browOuterUpLeft"), 0) && nclose(weigh(frown(2.5), "browOuterUpRight"), 0.15));
    assert.ok(nclose(weigh(frown(2.5), "browInnerUp"), 0.6));
    const raised = speak([line], [visit("wonder", 0, { browInnerUp: 0.6 })], undefined, [cadence]);
    assert.ok(nclose(weigh(raised(2.5), "browInnerUp"), 0.72));
    // The window opens in the middle of the first movement, which is left out whole.
    const late = speak([line], [], undefined, [{ ...cadence, start: 2.4 }]);
    assert.equal(weigh(late(2.5), "browInnerUp"), 0);
    assert.ok(nclose(weigh(late(3.5), "browInnerUp"), 0.15));
  });

  test("keeps a tense face beneath every expression, and lets an expression or speech take the muscles over", () => {
    const style: IFaceSource.ITension = { ...interval, fade: 0, activation: 0.3, blend: 2 };
    const layer: IFaceSource.ITension = { start: 6, end: 10, fade: 1, activation: 0.4 };
    const read = bind([visit("soften", 2, { eyeSquintLeft: 0 })], undefined, [style, layer]);
    for (const channel of ["eyeSquintLeft", "eyeSquintRight", "mouthPressLeft", "mouthPressRight"] as const) {
      assert.equal(read(0, channel), 0);
      assert.ok(nclose(read(1, channel), 0.15) && nclose(read(2, channel), 0.3));
      assert.ok(nclose(read(8, channel), 0.7), "two carriages add up");
    }
    // The expression states its own channel for the lids of the left eye alone.
    assert.equal(read(4, "eyeSquintLeft"), 0);
    assert.ok(nclose(read(4, "eyeSquintRight"), 0.3));
    const speaking = speak([spoken(["aa"], 3, 4)], [], undefined, [], [{ ...style, blend: undefined }]);
    assert.ok(nclose(weigh(speaking(1), "mouthPressLeft"), 0.3) && weigh(speaking(5), "mouthPressLeft") < 0.01);
    assert.ok(nclose(weigh(speaking(5), "eyeSquintLeft"), 0.3));
  });

  test("refuses a step inside the film, a missing instant and instants out of order", () => {
    function envelope(instants: Readonly<Record<string, number>>): IFaceSource.IExpression {
      return shown("smile", instants, { face: { type: "envelope",
        onset: "onset", hold: "hold", offset: "offset", end: "end", target: recipe({ jawOpen: 1 }) } });
    }
    assert.deepEqual(refused([envelope({ onset: 1, hold: 1, offset: 2, end: 3 })]),
      { producer: "motion.face", kind: "timing" });
    assert.deepEqual(refused([envelope({ onset: 1, hold: 2, offset: 3, end: 3 })]),
      { producer: "motion.face", kind: "timing" });
    assert.deepEqual(refused([envelope({ onset: 1, hold: 3, offset: 2, end: 4 })]),
      { producer: "motion.face", kind: "timing" });
    assert.deepEqual(refused([envelope({ onset: 1, hold: 2, end: 4 })]),
      { producer: "motion.face", kind: "reference" });
  });
});
