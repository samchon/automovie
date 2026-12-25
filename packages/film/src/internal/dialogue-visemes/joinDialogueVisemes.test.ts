import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDialogueVisemeCompilation,
  IAutoMovieJoinDialogueVisemes,
  IAutoMovieProductionDialogueLine,
  IAutoMovieProductionLipSyncJoin,
  IAutoMovieProductionViseme,
} from "@automovie/interface";

import { joinDialogueVisemes } from "./joinDialogueVisemes";

const LINE: IAutoMovieProductionDialogueLine = { id: "l1", text: "map", language: "en", speaker: "ana", startFrame: 10, endFrame: 20 };

function unavailableJoin(compiled: IAutoMovieDialogueVisemeCompilation): IAutoMovieProductionLipSyncJoin.IUnavailable {
  const { join, timeline } = compiled;
  assert.ok(!join.success && join.value.type === "not-run");
  assert.equal(join.errors.length, 1);
  assert.equal(timeline, null);
  return join.value;
}

function props(overrides: Partial<IAutoMovieJoinDialogueVisemes.IProps>): IAutoMovieJoinDialogueVisemes.IProps {
  return {
    line: LINE,
    bindings: [{ speaker: "ana", actor: "actor-1" }],
    visemes: [
      { phoneme: "m", viseme: "PP", startSample: 2000, endSample: 4000 },
      { phoneme: "a", viseme: "aa", startSample: 4000, endSample: 8000 },
    ],
    sourceSampleRate: 48_000,
    fps: 24,
    ...overrides,
  };
}

function line(
  speaker: string | null = "narrator",
): IAutoMovieProductionDialogueLine {
  return {
    id: "line",
    text: "A line",
    language: "en",
    ...(speaker === null ? {} : { speaker }),
    startFrame: 10,
    endFrame: 20,
  };
}

const visemes: IAutoMovieProductionViseme[] = [
  { phoneme: "a", viseme: "aa", startSample: 4_000, endSample: 10_000 },
  { phoneme: "i", viseme: "I", startSample: 14_000, endSample: 18_000 },
];

const rates: { sourceSampleRate: number; fps: number } = {
  sourceSampleRate: 48_000,
  fps: 24,
};

describe("joinDialogueVisemes", (): void => {
  test("binds the unique speaker, starts at the first viseme and fills gaps between visemes with silence on the film clock", (): void => {
    // 2000 samples per frame at 24 fps from the line's frame 10.
    assert.deepEqual(joinDialogueVisemes(props({})), {
      join: { success: true, value: { type: "available", actor: "actor-1", timing: "emission" } },
      timeline: {
        line: "l1",
        actor: "actor-1",
        ranges: [
          { startFrame: 11, endFrame: 12, viseme: "PP" },
          { startFrame: 12, endFrame: 14, viseme: "aa" },
        ],
      },
    });
    const gapped = joinDialogueVisemes(props({ visemes: [
      { phoneme: "m", viseme: "PP", startSample: 0, endSample: 2000 },
      { phoneme: "a", viseme: "aa", startSample: 4000, endSample: 6000 },
    ] }));
    assert.deepEqual(gapped.timeline!.ranges, [
      { startFrame: 10, endFrame: 11, viseme: "PP" },
      { startFrame: 11, endFrame: 12, viseme: "sil" },
      { startFrame: 12, endFrame: 13, viseme: "aa" },
    ]);
  });

  test("reports an undeclared, unbound or ambiguous speaker without a timeline", (): void => {
    const { speaker: _, ...unspoken } = LINE;
    assert.deepEqual(unavailableJoin(joinDialogueVisemes(props({ line: unspoken }))), { type: "not-run", reason: "speaker-not-declared" });
    assert.deepEqual(unavailableJoin(joinDialogueVisemes(props({ bindings: [] }))), { type: "not-run", reason: "speaker-actor-not-found" });
    assert.deepEqual(
      unavailableJoin(joinDialogueVisemes(props({ bindings: [{ speaker: "ana", actor: "a" }, { speaker: "ana", actor: "b" }] }))),
      { type: "not-run", reason: "speaker-actor-ambiguous" },
    );
  });

  test("keeps the free part of a viseme and warns of missing timing, a line without a span and an overlap", (): void => {
    function read(overrides: Partial<IAutoMovieJoinDialogueVisemes.IProps>): unknown[] {
      const { join, timeline } = joinDialogueVisemes(props(overrides));
      return [join.success, join.warnings?.map(({ path }) => path), timeline?.ranges.map(({ startFrame, endFrame }) => [startFrame, endFrame])];
    }
    // 2000 samples per frame from frame 10, and the line ends at sample 20000.
    assert.deepEqual(read({ visemes: [] }), [true, ["$input.visemes"], []]);
    assert.deepEqual(read({ line: { ...LINE, startFrame: -1 } }), [true, ["$input.line"], []]);
    assert.deepEqual(read({ line: { ...LINE, endFrame: 10 } }), [true, ["$input.line"], []]);
    assert.deepEqual(read({ visemes: [
      { phoneme: "m", viseme: "PP", startSample: 0, endSample: 4000 },
      { phoneme: "a", viseme: "aa", startSample: 2000, endSample: 6000 },
    ] }), [true, ["$input.visemes[1]"], [[10, 12], [12, 13]]]);
    assert.deepEqual(read({ visemes: [
      { phoneme: "a", viseme: "aa", startSample: -2000, endSample: 2000 },
      { phoneme: "m", viseme: "PP", startSample: 4000, endSample: 4000 },
      { phoneme: "a", viseme: "aa", startSample: 18_000, endSample: 22_000 },
    ] }), [true, ["$input.visemes[0]", "$input.visemes[1]", "$input.visemes[2]"], [[10, 11], [11, 19], [19, 20]]]);
  });

  test("throws for a rate that is not positive", (): void => {
    assert.throws((): unknown => joinDialogueVisemes(props({ fps: 0 })), /positive rates/);
  });

  test("supplied emission-frame visemes join explicitly and preserve gaps", (): void => {
    const compiled: IAutoMovieDialogueVisemeCompilation =
      joinDialogueVisemes({
        line: line(),
        bindings: [{ speaker: "narrator", actor: "actor" }],
        visemes,
        ...rates,
      });
    if (compiled.timeline === null)
      throw new Error("positive dialogue join unexpectedly produced no timeline");
    assert.deepEqual({
        join: compiled.join,
        ranges: compiled.timeline.ranges,
      }, {
        join: {
          success: true,
          value: {
            type: "available",
            actor: "actor",
            timing: "emission",
          },
        },
        ranges: [
          { startFrame: 12, endFrame: 15, viseme: "aa" },
          { startFrame: 15, endFrame: 17, viseme: "sil" },
          { startFrame: 17, endFrame: 19, viseme: "I" },
        ],
      }, "an explicit speaker join creates a gap-free emission-clock timeline");

    assert.deepEqual({
        missingSpeaker: unavailableJoin(joinDialogueVisemes({
          line: line(null),
          bindings: [],
          visemes,
          ...rates,
        })),
        missingActor: unavailableJoin(joinDialogueVisemes({
          line: line(),
          bindings: [],
          visemes,
          ...rates,
        })),
        ambiguous: unavailableJoin(joinDialogueVisemes({
          line: line(),
          bindings: [
            { speaker: "narrator", actor: "one" },
            { speaker: "narrator", actor: "two" },
          ],
          visemes,
          ...rates,
        })),
      }, {
        missingSpeaker: { type: "not-run", reason: "speaker-not-declared" },
        missingActor: { type: "not-run", reason: "speaker-actor-not-found" },
        ambiguous: { type: "not-run", reason: "speaker-actor-ambiguous" },
      }, "missing and ambiguous speaker facts remain closed not-run outcomes");
  });
});
