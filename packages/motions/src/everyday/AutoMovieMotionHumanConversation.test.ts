import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanConversation,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanRefusal,
} from "../index";

/**
 * Each change of speaker opens a glance at the same partner's face.
 *
 * Scenarios:
 *
 * 1. At second 1, the participant looks at the partner who starts speaking.
 * 2. At second 3, the participant looks at that partner when taking the floor.
 * 3. The anchored second turn replays when the preceding turn is removed.
 * 4. The glance command and its template refuse a negative start, a
 *    zero-length turn and a duplicate anchor.
 */
describe("everyday conversation gaze plan", () => {
  test("Each change of speaker opens a glance at the same partner's face", () => {
    const reply: IAutoMovieMotionHumanConversation.ITurn = {
      speaker: "listener",
      start: 3,
      end: 15,
      anchor: "reply",
    };
    const props: Parameters<typeof AutoMovieMotionHumanConversation.gaze>[0] = {
      subject: "listener",
      partner: "partner",
      eyes: 1.6,
      random: AutoMovieEngineRandom.createRandom(
        AutoMovieEngineRandom.deriveSeed("conversation-partner"),
      ),
      turns: [{ speaker: "partner", start: 1, end: 2 }, reply],
    };
    const layers: IAutoMovieMotionHumanGaze.ILayer[] =
      AutoMovieMotionHumanConversation.gaze(props);
    for (const start of [1, 3])
      assert.deepEqual(layers.find((layer) => layer.start === start)?.target, { kind: "person", subject: "partner", region: "face" }, `partner at turn opening ${start}`);

    const preceded: IAutoMovieMotionHumanGaze.ILayer[] = layers.filter(
      (layer: IAutoMovieMotionHumanGaze.ILayer): boolean =>
        layer.start >= reply.start,
    );
    const isolated: IAutoMovieMotionHumanGaze.ILayer[] =
      AutoMovieMotionHumanConversation.gaze({ ...props, turns: [reply] });
    assert.deepEqual(isolated.length, preceded.length, "reply layer count");
    for (const [index, expected] of isolated.entries()) {
      const observed: IAutoMovieMotionHumanGaze.ILayer = preceded[index]!;
      assert.ok(nclose(observed.start, expected.start, 1e-12), `reply layer ${index} begins at the same second`);
      assert.deepEqual(observed.with, expected.with, `reply layer ${index} recruit`);
      if (expected.target.kind === "point")
        assert.ok(observed.target.kind === "point" &&
            observed.target.frame === expected.target.frame &&
            vclose(observed.target.at, expected.target.at, 1e-12), `reply layer ${index} replays its aversion`);
      else
        assert.deepEqual(observed.target, expected.target, `reply layer ${index} replays its person target`);
    }

    for (const [axis, turns] of [
      ["turns.start", [{ ...reply, start: -0.01 }]],
      ["turns.end", [{ ...reply, end: reply.start }]],
      ["turns.anchor", [{ ...reply, start: 0, end: 2 }, reply]],
    ] as const)
      for (const plan of [
        (): IAutoMovieMotionHumanGaze.ILayer[] =>
          AutoMovieMotionHumanConversation.gaze({ ...props, turns }),
        (): IAutoMovieMotionHumanGaze.ILayer[] =>
          AutoMovieMotionHumanLook.glances({
            ...props,
            turns,
            partner: (): string => props.partner,
          }),
      ])
        assert.throws(
          plan,
          (error: unknown): boolean =>
            error instanceof AutoMovieMotionHumanRefusal &&
            error.kind === "parameter" &&
            error.axis === axis,
          axis,
        );
  });
});

/**
 * A narrow attention window includes its active predecessor, clipped by its
 * release or the next target. Simultaneous cues leave the last one active.
 *
 * Scenarios:
 *
 * 1. A window begins inside a face cue and ends in a quiet gap.
 * 2. A window crosses releases, an aversion and two simultaneous cues.
 * 3. A window starts at the simultaneous cues or ends at a new face cue.
 * 4. A final cue with no release supplies the face time after its onset.
 * 5. The look command and the conversation reader refuse nonfinite
 *    endpoints and an end at or before the start.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify active predecessors, releases, ties, and quiet gaps.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public attention share across a short ordered list of face and point targets.
 * @evidence contracts/development/testing.md#independent-expectations The face seconds are counted directly from the authored start and release instants.
 */
describe("everyday conversation share range", () => {
  test("A narrow attention window includes its active predecessor, clipped by its release or the next target", () => {
    const face: IAutoMovieMotionTarget = {
      kind: "person",
      subject: "a",
      region: "face",
    };
    const away: IAutoMovieMotionTarget = {
      kind: "point",
      at: { x: 0.5, y: 1.6, z: 1 },
      frame: "performer",
    };
    const layers: readonly IAutoMovieMotionHumanGaze.ILayer[] = [
      { target: face, start: 0.5, end: 1.5 },
      { target: away, start: 2 },
      { target: away, start: 3 },
      { target: face, start: 3, end: 3.25 },
      { target: face, start: 4 },
      { target: away, start: 5.5, end: 6 },
      { target: face, start: 10 },
    ];
    for (const [start, end, seconds] of [
      [1, 1.75, 0.5],
      [1, 4.5, 1.25],
      [3, 3.25, 0.25],
      [4.25, 5, 0.75],
      [5.5, 10, 0],
      [11, 12, 1],
    ] as const)
      assert.ok(nclose(
          AutoMovieMotionHumanConversation.share({ layers, start, end }),
          seconds / (end - start),
          1e-12,
        ), `face time from ${start} to ${end}`);

    for (const [start, end, axis] of [
      [3, 3, "end"],
      [3, 2.9, "end"],
      [3, Infinity, "end"],
      [-Infinity, 3, "start"],
    ] as const)
      for (const share of [
        AutoMovieMotionHumanConversation.share,
        AutoMovieMotionHumanLook.share,
      ])
        assert.throws(
          () => share({ layers, start, end }),
          (error: unknown): boolean =>
            error instanceof AutoMovieMotionHumanRefusal &&
            error.kind === "parameter" &&
            error.axis === axis,
        );
  });
});
