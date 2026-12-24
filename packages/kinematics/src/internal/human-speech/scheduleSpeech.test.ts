import { nclose } from "@automovie/config";
import type {
  AutoMovieViseme,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanBinding as Binding,
  IAutoMovieMotionPerformance as Performance,
  IAutoMovieMotionSpeechCue,
  IAutoMovieMotionSpeechLine,
  IAutoMovieMotionSpeechTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPerformanceTiming } from "../performance/IPerformanceTiming";
import { registerPhaseClock } from "../performance/registerPhaseClock";
import { resolveInstant } from "../performance/resolveInstant";
import { schedulePerformance } from "../performance/schedulePerformance";

const clock = registerPhaseClock({ register: (definition) => definition.execute });
const context: Context = {
  member: () => undefined, index: () => [], untracked: () => assert.fail(),
  size: () => assert.fail(), digest: (value) => JSON.stringify(value),
  service: (_, fn, input) => fn(input),
};

type Action = Performance.IAction;

/** An action of two phases, a second each, with the parts of its binding. */
function act(
  performer: string,
  id: string,
  own: Partial<Action> = {},
  parts: NonNullable<Binding["groups"]>[string] = [],
): IPerformanceCall {
  const binding: Binding<string, string> = {
    timing: { phases: [{ name: "lead", length: 1 }, { name: "tail", length: 1 }] }, groups: { parts },
  };
  return {
    performer, ordinal: 0, index: performer === "a" ? 0 : 1,
    action: { id, program: { type: "reference", target: "program", id: "act" },
      bindings: [{ type: "human", name: "actor", performer, binding }], ...own },
    program: { id: "act", outputs: ["play"], children: [[]], parameters: [{ name: "actor", type: "human" }],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "parts" }], policy: {},
      } }] },
  };
}

/** One second at 20 frames per second: two phrases around a pause, three words, two accents. */
function line(name: string, own: Partial<IAutoMovieMotionSpeechLine> = {}): IAutoMovieMotionSpeechLine {
  const shapes: readonly [AutoMovieViseme, number][] = [["PP", 2], ["aa", 6], ["sil", 4], ["O", 8]];
  let frame: number = 40;
  return {
    line: name, fps: 20,
    ranges: shapes.map(([viseme, frames]) => ({ viseme, startFrame: frame, endFrame: frame += frames })),
    words: [
      { text: "papa", startFrame: 40, endFrame: 48, stress: { frame: 44, strength: 1 } },
      { text: "oh", startFrame: 52, endFrame: 56 },
      { text: "no", startFrame: 56, endFrame: 60, stress: { frame: 58, strength: 0.5 } },
    ],
    phrases: [
      { startFrame: 40, endFrame: 48, ending: "level" },
      { startFrame: 52, endFrame: 60, ending: "falling" },
    ],
    ...own,
  };
}

function track(
  performer: string,
  name: string,
  start: IAutoMovieMotionSpeechTrack["start"],
  own: Partial<IAutoMovieMotionSpeechLine> = {},
): IAutoMovieMotionSpeechTrack {
  return { ...line(name, own), performer, start };
}

function cue(
  name: string,
  anchor: IAutoMovieMotionSpeechCue["anchor"],
  own: Partial<IAutoMovieMotionSpeechCue> = {},
): IAutoMovieMotionSpeechCue {
  return { type: "speech", performer: "a", line: name, anchor, ...own };
}

function schedule(
  calls: readonly IPerformanceCall[],
  speech: readonly IAutoMovieMotionSpeechTrack[] = [],
): ReturnType<typeof schedulePerformance> {
  return schedulePerformance(context, clock, ["a", "b"], calls, [],
    { performers: [{ id: "a", seed: 1 }, { id: "b", seed: 1 }], props: [] }, false,
    speech.map((item, index) => ({ index, track: item })));
}

function placed(...input: Parameters<typeof schedule>): IPerformanceTiming {
  const result = schedule(...input);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function refused(...input: Parameters<typeof schedule>): readonly (readonly [string, string, string])[] {
  const result = schedule(...input);
  assert.ok(!result.success);
  return result.errors.map(({ producer, kind, segments }) => [producer, kind, segments.join(".")] as const);
}

function starts(timing: IPerformanceTiming): Record<string, number> {
  return Object.fromEntries(timing.actions.map((row) => [row.action, row.interval.start]));
}

describe("spoken lines on the schedule", () => {
  test("names every instant of a line on the film clock, wherever its own clock began", () => {
    const timing = placed([], [track("a", "hello", 2)]);
    function at(anchor: IAutoMovieMotionSpeechCue["anchor"], index?: number, offset?: number): number | null {
      return resolveInstant(timing, cue("hello", anchor, { index, offset }));
    }
    const expected: readonly (readonly [IAutoMovieMotionSpeechCue["anchor"], readonly number[]])[] = [
      ["start", [2]], ["end", [3]], ["word", [2, 2.6, 2.8]], ["stress", [2.2, 2.9]],
      ["phraseStart", [2, 2.6]], ["phraseEnd", [2.4, 3]], ["pause", [2.5]],
    ];
    for (const [anchor, seconds] of expected) {
      for (const [index, second] of seconds.entries()) assert.ok(nclose(at(anchor, index)!, second, 1e-12), anchor);
      assert.equal(at(anchor, seconds.length), null, anchor);
    }
    assert.ok(nclose(at("stress", 1, -0.4)!, 2.5, 1e-12));
    assert.equal(resolveInstant(timing, cue("other", "start")), null);
    // The film lasts as long as somebody speaks.
    assert.deepEqual(timing.interval, { start: 0, end: 3 });
  });

  test("starts, delays and cuts actions on a line, and lines on actions and other lines", () => {
    const timing = placed([
      act("a", "nod", { at: cue("ask", "stress", { index: 1, offset: 0.1 }) }),
      act("b", "turn", { at: { ...cue("ask", "end"), latency: { mean: 0.2, spread: 0 } },
        until: cue("reply", "pause", { performer: "b" }) }),
    ], [
      track("b", "reply", { type: "instant", performer: "a", anchor: "nod", name: "tail" }),
      track("a", "ask", 1),
      track("a", "again", cue("reply", "end", { performer: "b" })),
    ]);
    assert.ok(nclose(starts(timing).nod!, 2, 1e-12));
    assert.ok(nclose(starts(timing).turn!, 2.2, 1e-12));
    assert.deepEqual(timing.speech!.map(({ performer, speech, start }) => [performer, speech.line, Math.round(start * 1e9) / 1e9]),
      [["a", "ask", 1], ["b", "reply", 3], ["a", "again", 4]]);
    const turn = timing.actions.find((row) => row.action === "turn")!;
    assert.ok(nclose(turn.interval.end, 3.5, 1e-12));
    assert.ok(nclose(timing.interval.end, 5, 1e-12));
  });

  test("speaks a line as a part of an action and stops the voice where the action is cut", () => {
    const speak = { type: "speak", props: { start: "lead", speech: line("inner") } } as const;
    const answer = act("b", "answer", { at: cue("inner", "word", { index: 1 }) });
    const whole = placed([answer, act("a", "tell", { at: 1 }, [speak])]);
    assert.ok(nclose(starts(whole).answer!, 1.6, 1e-12));
    assert.deepEqual(whole.speech!.map(({ start, end }) => [start, end]), [[1, 2]]);
    // The action may end within its own line, and takes the rest of the line with it.
    const cut = placed([act("a", "tell", { at: 1, until: cue("inner", "pause") }, [speak])]);
    assert.ok(nclose(cut.speech![0]!.end, 1.5, 1e-12) && nclose(cut.interval.end, 1.5, 1e-12));
    assert.equal(resolveInstant(cut, cue("inner", "word", { index: 1 })), null);
    assert.ok(refused([answer, act("a", "tell", { at: 1, until: { type: "share", ratio: 0.25 } }, [speak])])
      .some(([, kind, path]) => kind === "reference" && path.endsWith("at")));
  });

  test("lets a speaker without a place in the scene time an action by a word", () => {
    const timing = placed([act("a", "nod", { at: cue("intro", "word", { performer: "narrator", index: 1 }) })],
      [track("narrator", "intro", 1)]);
    // The second word starts at frame 52 of a line that begins at frame 40, at 20 frames per second.
    assert.ok(nclose(starts(timing).nod!, 1.6, 1e-12));
    assert.deepEqual(timing.speech!.map(({ performer, start, end }) => [performer, start, end]), [["narrator", 1, 2]]);
  });

  test("refuses lines one voice cannot speak and starts without a time", () => {
    function first(...input: Parameters<typeof schedule>): readonly [string, string, string] {
      return refused(...input)[0]!;
    }
    assert.deepEqual(first([], [track("a", "one", 1), track("a", "two", 1.5)]), ["motion.speech", "conflict", "speech.1"]);
    placed([], [track("a", "one", 1), track("a", "two", 2), track("b", "one", 1)]);
    assert.deepEqual(first([], [track("a", "one", 1), track("a", "one", 3)]), ["motion.speech", "duplicate", "speech.1.line"]);
    assert.deepEqual(first([], [track("a", "one", -1)]), ["motion.speech", "timing", "speech.0.start"]);
    assert.deepEqual(first([], [track("a", "one", cue("gone", "end"))]), ["motion.speech", "reference", "speech.0.start"]);
    // Two lines that wait for each other have no time.
    assert.equal(refused([], [track("a", "one", cue("two", "end")), track("a", "two", cue("one", "end"))]).length, 2);
    assert.deepEqual(first([], [track("a", "one", 1, { words: [{ text: "late", startFrame: 55, endFrame: 61 }] })]),
      ["motion.speech", "timing", "speech.0.words.0"]);
    assert.deepEqual(first([], [track("a", "one", 1, {
      words: [{ text: "off", startFrame: 41, endFrame: 44, stress: { frame: 45, strength: 1 } }] })]),
      ["motion.speech", "timing", "speech.0.words.0"]);
    const late = { type: "speak", props: { start: "tail", speech: line("inner", { fps: 10 }) } } as const;
    assert.deepEqual(first([act("a", "tell", {}, [late])]),
      ["motion.speech", "timing", "performers.a.actions.tell.parts.1.props.speech"]);
    assert.deepEqual(first([act("a", "tell", {}, [{ ...late, props: { ...late.props, start: "gone" } }])]),
      ["motion.speech", "reference", "performers.a.actions.tell.parts.1.props.start"]);
  });
});
