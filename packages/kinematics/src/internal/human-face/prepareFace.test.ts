import { nclose } from "@automovie/config";
import type {
  AutoMovieFacialControlChannel,
  IAutoMovieExpression,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanPartExpression,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
): (second: number, channel: AutoMovieFacialControlChannel) => number {
  const face = prepareFace({ performer: "a", mix, expressions, eyes: [] }, interval);
  if (!face.success) assert.fail(JSON.stringify(face.errors));
  return (second, channel) => {
    const { blendshapes }: IAutoMovieExpression = face.value(second);
    return blendshapes!.find((item) => item.channel === channel)!.weight;
  };
}

function refused(expressions: readonly IFaceSource.IExpression[]): { producer: string; kind: string } {
  const face = prepareFace({ performer: "a", expressions, eyes: [] }, interval);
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
    const eyes: readonly IFaceSource.IEyes[] = [{ index: 0, start: 0, end: 10, rate: 60, coupled: false }];
    const face = prepareFace({ performer: "a", seed: 3, eyes, expressions: [
      visit("wide", 0, { eyeWideLeft: 1 }), visit("sleep", 5, { eyeBlinkLeft: 1, eyeBlinkRight: 0.75 }),
    ] }, interval);
    assert.ok(face.success);
    let closed: number = 0;
    for (let i = 0; i <= 1000; ++i) {
      const weights: ReadonlyMap<AutoMovieFacialControlChannel, number> =
        new Map(face.value(i / 100).blendshapes!.map(({ channel, weight }) => [channel, weight]));
      closed = Math.max(closed, i < 500 ? weights.get("eyeBlinkRight")! : 0);
      assert.ok(weights.get("eyeWideLeft")! <= 1 - weights.get("eyeBlinkLeft")!);
      // The more open eye of the sleeper stays where the action holds it.
      if (i >= 600 && i <= 800) assert.equal(weights.get("eyeBlinkRight"), 0.75);
    }
    assert.ok(closed > 0.9);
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
