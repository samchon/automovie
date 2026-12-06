import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRandom,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieQuaternion,
  IAutoMovieRandom,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanConversation,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { strict as assert } from "node:assert";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Authored changes of speaker and addressee direct gaze in a group take.
 *
 * Scenarios:
 * 1. A addresses B and then C in adjacent spans. B replies after a gap.
 *    At each turn's opening the speaker faces their addressee and the other
 *    two participants face the speaker. The three held glances occupy three
 *    seconds of the 3.5-second conversation window.
 * 2. An anchored reply keeps its starts, ends and targets if an earlier turn
 *    is removed.
 * 3. Unknown group members, duplicate ids, self-addressed turns and
 *    overlapping spans produce typed refusals.
 * 4. The speaker's prepared requests drive public look actions. Shown head
 *    rotation changes sides at the redirect, replays after an earlier seek
 *    and passes the take verdicts.
 */
export async function test_motions_everyday_conversation_group_take(): Promise<void> {
  type Group = IAutoMovieMotionHumanConversation.IGroupGaze;
  type Turn = IAutoMovieMotionHumanConversation.IGroupTurn;
  type Glance = IAutoMovieMotionHumanGaze.ILayer;

  const turns: readonly Turn[] = [
    { speaker: "a", addressee: "b", start: 0.5, end: 1.5 },
    { speaker: "a", addressee: "c", start: 1.5, end: 2.5 },
    { speaker: "b", addressee: "a", start: 3, end: 4 },
  ];
  const seeded: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed("group-conversation"),
  );
  // At this draw both role means give a dwell longer than the one-second spans.
  const props: Group = {
    subject: "a",
    participants: ["a", "b", "c"],
    turns,
    eyes: 1.6,
    random: { ...seeded, float: (): number => 0.75 },
  };
  const speaker: Glance[] = AutoMovieMotionHumanConversation.groupGaze(props);
  for (const [subject, expected] of [
    ["a", ["b", "c", "b"]],
    ["b", ["a", "a", "a"]],
    ["c", ["a", "a", "b"]],
  ] as const) {
    const glances: Glance[] =
      subject === "a"
        ? speaker
        : AutoMovieMotionHumanConversation.groupGaze({ ...props, subject });
    TestValidator.equals(`${subject}'s glance count`, glances.length, 3);
    for (const [i, glance] of glances.entries()) {
      TestValidator.equals(`${subject}'s turn ${i + 1} target`, glance.target, {
        kind: "person",
        subject: expected[i]!,
        region: "face",
      });
      TestValidator.predicate(
        `${subject}'s turn ${i + 1} keeps the authored boundaries`,
        nclose(glance.start, turns[i]!.start, 1e-12) &&
          glance.end !== undefined &&
          nclose(glance.end, turns[i]!.end, 1e-12),
      );
    }
  }
  TestValidator.predicate(
    "the half-second gap is outside the face time",
    nclose(
      AutoMovieMotionHumanConversation.share({
        layers: speaker,
        start: 0.5,
        end: 4,
      }),
      3 / 3.5,
      1e-12,
    ),
  );

  const reply: Turn = { ...turns[2]!, anchor: "reply", end: 10 };
  const isolated: Glance[] = AutoMovieMotionHumanConversation.groupGaze({
    ...props,
    turns: [reply],
    random: seeded,
  });
  const preceded: Glance[] = AutoMovieMotionHumanConversation.groupGaze({
    ...props,
    turns: [turns[0]!, reply],
    random: seeded,
  }).filter((glance: Glance): boolean => glance.start >= 3);
  TestValidator.equals(
    "anchored glance count",
    preceded.length,
    isolated.length,
  );
  for (const [i, glance] of isolated.entries()) {
    const replay: Glance = preceded[i]!;
    TestValidator.predicate(
      `anchored glance ${i + 1} replays its clock`,
      nclose(replay.start, glance.start, 1e-12) &&
        (replay.end === undefined || glance.end === undefined
          ? replay.end === glance.end
          : nclose(replay.end, glance.end, 1e-12)),
    );
    TestValidator.equals(
      `anchored glance ${i + 1} recruitment`,
      replay.with,
      glance.with,
    );
    if (glance.target.kind === "point" && replay.target.kind === "point") {
      TestValidator.equals(
        `anchored aversion ${i + 1} frame`,
        replay.target.frame,
        glance.target.frame,
      );
      TestValidator.predicate(
        `anchored aversion ${i + 1} direction`,
        vclose(replay.target.at, glance.target.at, 1e-12),
      );
    } else
      TestValidator.equals(
        `anchored face ${i + 1} target`,
        replay.target,
        glance.target,
      );
  }

  for (const [kind, axis, patch] of [
    ["participant", "subject", { subject: "absent" }],
    ["parameter", "participants", { participants: ["a", "b", "b"] }],
    ["parameter", "participants", { participants: ["a", "b", ""] }],
    ["parameter", "eyes", { eyes: 0 }],
    [
      "participant",
      "turns.speaker",
      { turns: [{ ...turns[0]!, speaker: "absent" }] },
    ],
    [
      "participant",
      "turns.addressee",
      { turns: [{ ...turns[0]!, addressee: "absent" }] },
    ],
    ["parameter", "turns.addressee", { turns: [{ ...turns[0]!, addressee: "a" }] }],
    ["parameter", "turns.start", { turns: [{ ...turns[0]!, start: -0.1 }] }],
    [
      "parameter",
      "turns.start",
      { turns: [turns[0]!, { ...turns[1]!, start: 1.49 }] },
    ],
    ["parameter", "turns.end", { turns: [{ ...turns[0]!, end: 0.5 }] }],
    ["parameter", "turns.end", { turns: [{ ...turns[0]!, end: Infinity }] }],
    [
      "parameter",
      "turns.anchor",
      { turns: turns.slice(0, 2).map((turn: Turn) => ({ ...turn, anchor: "same" })) },
    ],
  ] satisfies readonly [string, string, Partial<Group>][])
    assert.throws(
      () => AutoMovieMotionHumanConversation.groupGaze({ ...props, ...patch }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === kind &&
        error.axis === axis,
      axis,
    );

  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performers: IAutoMovieMotionHumanPerformer[] = [
    { subject: "a", x: 0, z: 0, yaw: 0 },
    { subject: "b", x: 1.15, z: 2.1, yaw: 180 },
    { subject: "c", x: -1.15, z: 2.1, yaw: 180 },
  ].map(({ subject, x, z, yaw }): IAutoMovieMotionHumanPerformer => ({
    subject,
    at: { x, y: 0, z },
    yaw,
    body,
    proficiency: { type: "level", level: "trained" },
  }));
  let speaking = AutoMovieMotionHumanChain.subject("a");
  let cursor: number = 0;
  for (const [i, glance] of speaker.entries()) {
    if (cursor < glance.start)
      speaking = speaking.play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: glance.start - cursor, sway: 0 },
      });
    speaking = speaking.play({
      name: "look",
      template: AutoMovieMotionHumanEveryday.look,
      params: {
        target: glance.target,
        recruit: "head",
        duration: glance.end! - glance.start,
      },
      anchor: `turn-${i}`,
    });
    cursor = glance.end!;
  }
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "show-group-conversation",
    performers,
    composition: {
      type: "parallel",
      parts: [
        speaking.node,
        ...["b", "c"].map((subject: string) =>
          AutoMovieMotionHumanChain.subject(subject).play({
            name: "stand",
            template: AutoMovieMotionHumanEveryday.stand,
            params: { hold: 4, sway: 0 },
          }).node,
        ),
      ],
    },
  });
  for (const [i, turn] of turns.entries())
    TestValidator.predicate(
      `shown turn ${i + 1} onsets on the film clock`,
      nclose(take.time({ of: `turn-${i}`, event: "start" }), turn.start, 1e-12),
    );

  const bones: (t: number) => IAutoMovieResolvedBones = take.bones("a");
  function head(t: number): IAutoMovieQuaternion {
    return bones(t)[AutoMovieEngineBoneIndex.head]!.worldRotation;
  }
  const after: IAutoMovieQuaternion = head(2);
  const before: IAutoMovieQuaternion = head(1);
  TestValidator.predicate(
    "shown gaze changes sides and replays after a backward seek",
    AutoMovieEngineQuaternion.rotateVector(before, { x: 0, y: 0, z: 1 }).x > 0.1 &&
      AutoMovieEngineQuaternion.rotateVector(after, { x: 0, y: 0, z: 1 }).x < -0.1 &&
      qclose(head(2), after, 1e-12),
  );
  assertTakeClean("group conversation", take);
}
