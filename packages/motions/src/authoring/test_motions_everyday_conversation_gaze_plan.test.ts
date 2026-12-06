import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanConversation,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { strict as assert } from "node:assert";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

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
export function test_motions_everyday_conversation_gaze_plan(): void {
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
    TestValidator.equals(
      `partner at turn opening ${start}`,
      layers.find((layer) => layer.start === start)?.target,
      { kind: "person", subject: "partner", region: "face" },
    );

  const preceded: IAutoMovieMotionHumanGaze.ILayer[] = layers.filter(
    (layer: IAutoMovieMotionHumanGaze.ILayer): boolean =>
      layer.start >= reply.start,
  );
  const isolated: IAutoMovieMotionHumanGaze.ILayer[] =
    AutoMovieMotionHumanConversation.gaze({ ...props, turns: [reply] });
  TestValidator.equals("reply layer count", isolated.length, preceded.length);
  for (const [index, expected] of isolated.entries()) {
    const observed: IAutoMovieMotionHumanGaze.ILayer = preceded[index]!;
    TestValidator.predicate(
      `reply layer ${index} begins at the same second`,
      nclose(observed.start, expected.start, 1e-12),
    );
    TestValidator.equals(
      `reply layer ${index} recruit`,
      observed.with,
      expected.with,
    );
    if (expected.target.kind === "point")
      TestValidator.predicate(
        `reply layer ${index} replays its aversion`,
        observed.target.kind === "point" &&
          observed.target.frame === expected.target.frame &&
          vclose(observed.target.at, expected.target.at, 1e-12),
      );
    else
      TestValidator.equals(
        `reply layer ${index} replays its person target`,
        observed.target,
        expected.target,
      );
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
}
