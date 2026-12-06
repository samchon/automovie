import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Follow keeps a placed native walk's displacement and contact clock.
 *
 * Scenarios:
 *
 * 1. A follower offset to the side uses the same walk after mapping film
 *    seconds to a different action clock, then holds the final stance.
 * 2. A stationary anchored partner leaves the follower's entry in place.
 * 3. A subject alone, another subject's anchor and an interrupted walk refuse
 *    during preparation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared clock, held stance, and three anchor refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Step.follow on the public Step.locomote result and reads both displayed stances through the evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Rigid translation preserves the supplied spacing and the named footfalls occur at the same film second by construction.
 */
export async function test_motions_authoring_step_follow(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const leader: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { subject: "leader", offset: 8 },
  );
  const leaderPhases = AutoMovieMotionHumanPhases.sequence(leader, {
    phases: [
      { name: "waiting", length: 0.5, fixed: true },
      { name: "walking", length: 3, fixed: true },
    ],
  });
  const walk: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    leader,
    {
      phases: leaderPhases,
      base: AutoMovieMotionHumanStep.locomote(leader, {
        phases: leaderPhases,
        mode: "walk",
        path: [{ x: 0, y: 0, z: 1.25 }],
        start: "walking",
        end: "end",
      }),
      parts: [],
    },
  );
  const still: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    leader,
    {
      phases: leaderPhases,
      base: AutoMovieMotionHumanBase.entered(leader, { phases: leaderPhases }),
      parts: [],
    },
  );
  const placed: IAutoMovieMotionHumanPlacedAction = {
    subject: leader.subject,
    name: "walk",
    family: "walk",
    params: {},
    motion: walk,
    offset: leader.offset,
    entryTime: leader.offset,
    end: leader.offset + walk.end,
  };
  const spacing: IAutoMovieVector3 = { x: 0.8, y: 0, z: 0 };
  const partnerPlan: IAutoMovieMotionHumanActionPlan = {
    end: walk.end,
    events: [],
    contacts: [],
    posture: (): never => {
      throw new Error("follow must use the anchored tracks");
    },
  };
  const follower: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      subject: "follower",
      offset: 8.25,
      at: spacing,
      partners: [{ subject: leader.subject, body, plan: partnerPlan }],
      actions: {
        walk: placed,
        still: { ...placed, motion: still },
        wrong: { ...placed, subject: "another actor" },
        cut: { ...placed, end: placed.end - 0.25 },
      },
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(follower, {
    phases: [
      { name: "waiting", length: 0.25, fixed: true },
      { name: "following", length: 3, fixed: true },
      { name: "settled", length: 0.5, fixed: true },
    ],
  });
  const props = {
    phases,
    partner: leader.subject,
    start: "following",
    end: "settled",
  } as const;
  const follow: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanStep.follow(
    follower,
    { ...props, anchor: "walk" },
  );
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(follower, { phases });
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    follower,
    { phases, base, parts: [follow] },
  );
  const leaderAt = AutoMovieMotionHumanEvaluator.prepareRead(body, walk);
  const followerAt = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = motionActionContext.prepareDisplay(body);
  const marks: readonly IAutoMovieMotionEvent[] = walk.events.filter(
    ({ name }): boolean => /(?:ToeOff|HeelStrike)\d+$/.test(name),
  );
  TestValidator.predicate("the follower keeps the leader's named footfalls in film time",
    marks.length > 0 && marks.length === follow.events.length &&
    marks.every(({ name, time }): boolean => follow.events.some((event): boolean =>
      event.name === name && nclose(event.time + follower.offset, time + leader.offset, 1e-9),
    )),
  );
  for (const time of [3.4, 1.17, 0.5, 2.13, 1.17]) {
    const across = leaderAt(time, []);
    const behind = followerAt(time - 0.25, []);
    TestValidator.predicate(
      "the root offset is the entry spacing",
      vclose(behind.root, AutoMovieEngineVector3.add(across.root, spacing)),
    );
    const acrossBones = display(across).bones;
    const behindBones = display(behind).bones;
    for (const foot of ["leftFoot", "rightFoot"] as const) {
      const index: number = AutoMovieEngineBoneIndex[foot];
      TestValidator.predicate(
        `the ${foot} follows the translated ankle path`,
        vclose(
          behindBones[index]!.worldPosition,
          AutoMovieEngineVector3.add(acrossBones[index]!.worldPosition, spacing),
        ),
      );
    }
  }
  TestValidator.predicate(
    "the settled root holds past the following window",
    vclose(followerAt(3.5, []).root, followerAt(3.24, []).root),
  );
  TestValidator.predicate(
    "both final plants hold through the follower's phase end",
    ["leftFoot", "rightFoot"].every((part): boolean =>
      follow.contacts.some(
        (contact): boolean => contact.part === part && contact.end === 1,
      ),
    ),
  );
  const stationary: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanStep.follow(follower, { ...props, anchor: "still" });
  TestValidator.equals(
    "a stationary grounded leader needs no new track",
    stationary.tracks.length,
    0,
  );
  for (const anchor of [undefined, "wrong", "cut"]) {
    let refusal: unknown;
    try {
      AutoMovieMotionHumanStep.follow(follower, {
        ...props,
        ...(anchor === undefined ? {} : { anchor }),
      });
    } catch (error: unknown) {
      refusal = error;
    }
    TestValidator.predicate(`the ${anchor ?? "missing"} anchor refuses as a participant`,
      refusal instanceof AutoMovieMotionHumanRefusal &&
      refusal.kind === "participant" && refusal.axis === "anchor",
    );
  }
}
