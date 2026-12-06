import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A fighting-stance step (`AutoMovieMotionHumanStep.shuffle`) moves each foot
 * from where the entry stood it to the same place moved by the travel, on
 * minimum-jerk progress over its window. The root follows the ankle midpoint
 * horizontally and lowers to keep the stance within reach.
 *
 * Scenarios:
 *
 * 1. Travelling 0.3 m ahead, the left first over `[lift, follow]` and the
 *    right stepping over `[follow, rest]`: each ankle stands exactly at its
 *    entry place before its window and at the entry place plus the travel
 *    from its landing to the end; at the middle of the left's window the
 *    minimum-jerk progress is 1/2, so the ankle is half way along and raised
 *    by exactly `step.clearance` (the parabola 4c·s(1−s) at s = 1/2).
 * 2. The root moves half the travel at the first landing and lowers to keep
 *    a five-degree knee bend. It restores entry height at the settled stance.
 * 3. The plants are each foot's windows on the floor as shares of the act
 *    (none of zero length), the event `step1` closes the step, and the part
 *    reports `step.clearance`.
 * 4. Two steps (`count` 2) of 0.3 s on phases of four 0.15 s phases: the
 *    second repeats the first one span later, so each ankle ends twice the
 *    travel ahead and `step2` closes the act.
 * 5. A turn of 30 degrees per step turns the root's heading by exactly 30
 *    degrees at the end.
 * 6. Refusals: no travel, turn or lead change (axis `travel`); a trailing
 *    step that lifts before the first lands (axis `follow.from`); steps that
 *    outlast the phases (axis `count`); a pivot that travels (axis `pivot`).
 * 7. An unreachable split refuses the travel before playback.
 * 8. An airborne foot lands first at the bearing foot's height, with no prior plant.
 * 9. A step without a follow holds the trailing ankle in place.
 * 10. The same props twice give the same samples.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the windows, the root, the plants, the repetition, the turn and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the shuffle's part on the entry base and samples the act's posture at the window boundaries and the window's middle.
 * @evidence contracts/development/testing.md#independent-expectations Each expected place is the entry ankle plus the travel times the minimum-jerk share, the rise the parabola's peak at half progress.
 */
export async function test_motions_authoring_step_shuffle(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<"lift" | "follow" | "rest" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: 0.2, event: false },
        { name: "follow", length: 0.2, event: false },
        { name: "rest", length: 0.2, event: false },
      ],
    });
  const travel: IAutoMovieVector3 = { x: 0, y: 0, z: 0.3 };
  const props: IAutoMovieMotionHumanStep.IShuffle<"lift" | "follow" | "rest" | "start" | "end"> = {
    phases,
    travel,
    first: "left",
    start: "lift",
    end: "follow",
    follow: { type: "step", start: "follow", end: "rest" },
  };
  type ReadPosture = (time: number) => IAutoMovieMotionHumanPosture;
  function compose(part: IAutoMovieMotionHumanPreparedPart, clock: IAutoMovieMotionHumanPhases<string> = phases, owner = context): ReadPosture {
    const motion = AutoMovieMotionHumanAuthoring.prepare(owner, {
      phases: clock,
      base: AutoMovieMotionHumanBase.entered(owner, { phases: clock }),
      parts: [part],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time) => read(time, [], undefined, owner.entry.posture);
  }
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  function foot(posture: IAutoMovieMotionHumanPosture, side: "left" | "right") {
    return demand.map(
      display(posture),
    )[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition;
  }
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanStep.shuffle(
    context,
    props,
  );
  const plan: ReadPosture = compose(part);
  const entry = context.entry;
  const ankle = (side: "left" | "right", seconds: number): IAutoMovieVector3 =>
    foot(plan(seconds), side);
  const clearance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.clearance",
  }).value;
  const lift: number = phases.time("lift");
  const follow: number = phases.time("follow");
  const rest: number = phases.time("rest");
  const end: number = phases.end;
  const moved = (side: "left" | "right"): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(entry.feet[side].ankle, travel);
  // Closed-form placements: exact up to binary64 rounding of the arc.
  TestValidator.predicate(
    "each ankle stands at its entry place before its window and moved after it",
    vclose(ankle("left", lift), entry.feet.left.ankle, 1e-9) &&
      vclose(ankle("left", follow), moved("left"), 1e-9) &&
      vclose(ankle("left", (rest + end) / 2), moved("left"), 1e-9) &&
      vclose(ankle("right", follow), entry.feet.right.ankle, 1e-9) &&
      vclose(ankle("right", rest), moved("right"), 1e-9),
  );
  const middle: IAutoMovieVector3 = ankle("left", (lift + follow) / 2);
  TestValidator.predicate(
    "half way through its window the ankle is half way along and raised by the clearance",
    vclose(
      middle,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          entry.feet.left.ankle,
          AutoMovieEngineVector3.scale(travel, 0.5),
        ),
        { x: 0, y: clearance, z: 0 },
      ),
      1e-9,
    ),
  );
  const hips: IAutoMovieResolvedBones = body.poseResolution
    .prepareBones(["leftUpperLeg", "rightUpperLeg"])
    .map(entry.pose);
  const { thigh, shank }: typeof body.measure = body.measure;
  const reachSquared: number =
    thigh ** 2 + shank ** 2 + 2 * thigh * shank * Math.cos((5 * Math.PI) / 180);
  const shifted: IAutoMovieVector3 = AutoMovieEngineVector3.scale(travel, 0.5);
  function allowance(
    side: AutoMovieHumanSide,
    ankle: IAutoMovieVector3,
  ): number {
    const hip: IAutoMovieVector3 =
      hips[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
    const across: number = Math.hypot(
      hip.x + shifted.x - ankle.x,
      hip.z + shifted.z - ankle.z,
    );
    return ankle.y + Math.sqrt(reachSquared - across * across) - hip.y;
  }
  const lowered: number = Math.min(
    0,
    allowance("left", moved("left")),
    allowance("right", entry.feet.right.ankle),
  );
  TestValidator.predicate(
    "the root follows the ankles horizontally and only lowers to keep reach",
    lowered < 0 &&
      vclose(plan(lift).root, entry.posture.root, 1e-9) &&
      vclose(
        plan(follow).root,
        AutoMovieEngineVector3.add(entry.posture.root, { ...shifted, y: lowered }),
        1e-9,
      ) &&
      vclose(
        plan((rest + end) / 2).root,
        AutoMovieEngineVector3.add(entry.posture.root, travel),
        1e-9,
      ),
  );
  const windows = (foot: "leftFoot" | "rightFoot"): (readonly [number, number])[] =>
    part.contacts!
      .filter((c: IAutoMovieMotionHumanPreparedContact): boolean => c.part === foot)
      .map((c: IAutoMovieMotionHumanPreparedContact): readonly [number, number] => [c.start, c.end]);
  const same = (
    actual: readonly (readonly [number, number])[],
    expected: readonly (readonly [number, number])[],
  ): boolean =>
    actual.length === expected.length &&
    actual.every(
      ([a, b], i: number): boolean =>
        nclose(a, expected[i]![0], 1e-12) && nclose(b, expected[i]![1], 1e-12),
    );
  TestValidator.predicate(
    "the plants are each foot's windows on the floor, the step closes with step1, and the clearance is reported",
    // The left lifts at the act's start, so it bears nothing before.
    lift === 0 &&
      same(windows("leftFoot"), [[follow / end, 1]]) &&
      same(windows("rightFoot"), [[0, follow / end], [rest / end, 1]]) &&
      part.events.length === 1 &&
      part.events[0]!.name === "step1" &&
      nclose(part.events[0]!.time, rest, 1e-12) &&
      part.defaults.some((use) => use.key === "step.clearance"),
  );

  // Two steps of 0.3 s each on 0.6 s phases: the second repeats the first one
  // span later.
  const halves: IAutoMovieMotionHumanPhases<"a" | "b" | "c" | "d" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "a", length: 0.15, event: false },
        { name: "b", length: 0.15, event: false },
        { name: "c", length: 0.15, event: false },
        { name: "d", length: 0.15, event: false },
      ],
    });
  const repeated: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanStep.shuffle(
    context,
    {
      phases: halves,
      travel,
      first: "left",
      start: "a",
      end: "b",
      follow: { type: "step", start: "b", end: "c" },
      count: 2,
    },
  );
  const repeatedPlan = compose(repeated, halves);
  const twiceAhead = (side: "left" | "right"): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      entry.feet[side].ankle,
      AutoMovieEngineVector3.scale(travel, 2),
    );
  TestValidator.predicate(
    "two steps end twice the travel ahead and step2 closes the act",
    vclose(foot(repeatedPlan(halves.end * (1 - Number.EPSILON)), "left"), twiceAhead("left"), 1e-9) &&
      vclose(foot(repeatedPlan(halves.end * (1 - Number.EPSILON)), "right"), twiceAhead("right"), 1e-9) &&
      repeated.events.map((e) => e.name).join(",") === "step1,step2" &&
      nclose(repeated.events[1]!.time, halves.end, 1e-12),
  );

  const turned: ReadPosture = compose(
    AutoMovieMotionHumanStep.shuffle(context, { ...props, turn: 30 }),
  );
  TestValidator.predicate(
    "a turn of 30 degrees turns the root's heading by 30 degrees",
    nclose(turned((rest + end) / 2).yaw, entry.posture.yaw + 30, 1e-9),
  );

  const refused = (task: () => unknown, axis: string): boolean => {
    try {
      task();
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis
      );
    }
  };
  TestValidator.predicate(
    "refusals name their axes",
    refused(
      () => AutoMovieMotionHumanStep.shuffle(context, { ...props, travel: { x: 0, y: 0.2, z: 0 } }),
      "travel",
    ) &&
      refused(
        () =>
          AutoMovieMotionHumanStep.shuffle(context, {
            ...props,
            follow: { type: "step", start: "lift", end: "rest" },
          }),
        "follow.from",
      ) &&
      refused(() => AutoMovieMotionHumanStep.shuffle(context, { ...props, count: 3 }), "count") &&
      refused(() => AutoMovieMotionHumanStep.shuffle(context, { ...props, pivot: "right" }), "pivot"),
  );
  TestValidator.predicate("an unreachable split refuses on travel", (): boolean => {
    try {
      AutoMovieMotionHumanStep.shuffle(context, {
        ...props,
        travel: { x: 0, y: 0, z: 2 * (thigh + shank) },
      });
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "travel"
      );
    }
  });

  // The left foot left 0.1 m in the air by an interrupted step.
  const raised: IAutoMovieMotionHumanActionContext<object> = {
    ...context,
    entry: {
      ...entry,
      feet: {
        ...entry.feet,
        left: {
          ...entry.feet.left,
          ankle: { ...entry.feet.left.ankle, y: entry.feet.left.ankle.y + 0.1 },
          planted: false,
        },
      },
    },
  };
  const landing: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanStep.shuffle(
    raised,
    {
      phases,
      travel: { x: 0, y: 0, z: 0 },
      start: "lift",
      end: "follow",
    },
  );
  const landed = compose(landing, phases, raised);
  TestValidator.predicate(
    "an airborne entry foot lands first at the bearing foot's height and bears nothing before",
    nclose(foot(landed(follow), "left").y, entry.feet.right.ankle.y, 1e-9) &&
      landing.contacts!.every(
        (c: IAutoMovieMotionHumanPreparedContact): boolean => c.part !== "leftFoot" || c.start > 0,
      ),
  );
  const single: ReadPosture = compose(
    AutoMovieMotionHumanStep.shuffle(context, {
      phases,
      travel,
      first: "left",
      start: "lift",
      end: "follow",
    }),
  );
  TestValidator.predicate(
    "a step without a follow keeps the trailing ankle on its plant",
    vclose(foot(single(follow), "left"), moved("left"), 1e-9) &&
      vclose(foot(single(follow), "right"), entry.feet.right.ankle, 1e-9),
  );

  const again: ReadPosture = compose(
    AutoMovieMotionHumanStep.shuffle(context, props),
  );
  const seconds: number[] = [0, lift, (lift + follow) / 2, follow, rest, end];
  TestValidator.predicate(
    "the same props give the same samples",
    seconds.every(
      (t: number): boolean =>
        JSON.stringify(plan(t)) === JSON.stringify(again(t)),
    ),
  );
}
