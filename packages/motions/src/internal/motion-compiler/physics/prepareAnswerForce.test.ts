import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { timeAnswerForce } from "../timing/timeAnswerForce";
import { prepareAnswerForce } from "./prepareAnswerForce";

const END: number = 3;

describe("prepareAnswerForce", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("sways over the planted feet under a light push and comes back", () => {
    const part = requireMotionValue(answer({ push: { speed: 0.05 } }));
    assert.deepEqual(part.events, []);
    assert.deepEqual(
      part.contacts.map(({ part, start, end }) => [part, start, end]),
      [["leftFoot", 0, 1], ["rightFoot", 0, 1]],
    );
    const read = posture(part);
    const rest: IAutoMovieMotionHumanPosture = read(0);
    // Pushed from ahead, the body moves back and returns.
    let farthest: number = 0;
    for (let t: number = 0; t <= END; t += 0.05)
      farthest = Math.min(farthest, read(t).root.z - rest.root.z);
    assert.ok(farthest < -0.001, `the root moved ${farthest} m`);
    assert.ok(Math.abs(read(END).root.z - rest.root.z) < 0.002);
    for (const t of [0.3, 1, END])
      for (const leg of ["leftLeg", "rightLeg"] as const) {
        const goal = read(t).limbs[leg]!;
        assert.deepEqual(goal.point, rest.limbs[leg]!.point, `${leg} at ${t} s`);
        assert.equal(goal.planted, true);
      }
    refused(answer({ push: { speed: 0.05 }, outcome: "step" }), "props.outcome");
  });

  test("steps under a hard push, lifting the stepping foot off the floor", () => {
    const part = requireMotionValue(answer({ push: { speed: 1.2 }, outcome: "step" }));
    const tipped: number = part.events.find(({ name }) => name === "tipped")!.time;
    const caught: number = part.events.find(({ name }) => name === "caught")!.time;
    assert.ok(0 < tipped && tipped < caught && caught < END);
    const gaps = (["leftFoot", "rightFoot"] as const).map(
      (foot) => part.contacts.filter(({ part }) => part === foot),
    );
    const stepping: number = gaps.findIndex((windows) => windows.length > 1);
    assert.ok(stepping >= 0, "one foot leaves the floor");
    const [before, after] = gaps[stepping]!;
    const lift: number = before!.end * END;
    const land: number = after!.start * END;
    assert.ok(Math.abs(caught - land) < 1e-9);
    assert.ok(Math.abs(tipped - (lift + land) / 2) < 1e-9);
    const leg = stepping === 0 ? "leftLeg" : "rightLeg";
    const stays = stepping === 0 ? "rightLeg" : "leftLeg";
    const read = posture(part);
    const rest: IAutoMovieMotionHumanPosture = read(0);
    const middle: IAutoMovieMotionHumanPosture = read((lift + land) / 2);
    assert.equal(middle.limbs[leg]!.planted, false);
    assert.ok(middle.limbs[leg]!.point.y > rest.limbs[leg]!.point.y + 0.01);
    // The foot lands behind, pushed from ahead, and the other stays put.
    const landed: IAutoMovieMotionHumanPosture = read(END);
    assert.ok(landed.limbs[leg]!.point.z < rest.limbs[leg]!.point.z - 0.05);
    assert.ok(Math.abs(landed.limbs[leg]!.point.y - rest.limbs[leg]!.point.y) < 1e-9);
    assert.deepEqual(landed.limbs[stays]!.point, rest.limbs[stays]!.point);
    refused(answer({ push: { speed: 1.2 }, outcome: "absorb" }), "props.outcome");

    // The time law reads the same answer before the action has a clock.
    const timed = requireMotionValue(
      timeAnswerForce(context, { start: "start", end: "end", push: { speed: 1.2 } }, "answer"),
    );
    assert.deepEqual(timed.events, part.events);
    assert.ok(timed.seconds > caught && timed.seconds <= END);
  });

  test("steps out with the foot on the side the body is pushed toward", () => {
    // The body faces +Z, so +X is its left.
    for (const [x, leg] of [[1, "leftLeg"], [-1, "rightLeg"]] as const) {
      const part = requireMotionValue(
        answer({ impulse: { x: x * 80, y: 0, z: 0 }, outcome: "step" }),
      );
      const read = posture(part);
      const rest: IAutoMovieMotionHumanPosture = read(0);
      const landed: IAutoMovieMotionHumanPosture = read(END);
      const moved: number = landed.limbs[leg]!.point.x - rest.limbs[leg]!.point.x;
      assert.ok(x * moved > 0.05, `${leg} moved ${moved} m pushed toward ${x}`);
      const other = leg === "leftLeg" ? "rightLeg" : "leftLeg";
      assert.deepEqual(landed.limbs[other]!.point, rest.limbs[other]!.point);
    }
  });

  test("an outcome the push does not give names the pushes that would give it", () => {
    function range(
      props: Partial<IAutoMovieMotionHumanForce.IRespond<"start" | "end">>,
    ): { minimum: number; maximum: number | null; unit: string } {
      const result = answer(props);
      assert.ok(!result.success);
      const feasible = result.errors[0]!.feasible;
      assert.ok(feasible?.kind === "range", JSON.stringify(feasible));
      return { minimum: feasible.minimum!, maximum: feasible.maximum ?? null, unit: feasible.unit! };
    }
    // A light push is absorbed: a step needs more, and a fall more still.
    const step = range({ push: { speed: 0.05 }, outcome: "step" });
    const fall = range({ push: { speed: 0.05 }, outcome: "fall" });
    assert.equal(step.unit, "m/s");
    assert.ok(0.05 < step.minimum && step.maximum !== null && step.minimum < step.maximum);
    assert.ok(step.maximum < fall.minimum);
    assert.equal(fall.maximum, null);
    // Both bounds are included, so each is a push that gives the outcome
    // asked, and the push just past it gives the next one.
    // A push near the step's end settles longer than this answer lasts, so
    // what is read is the outcome, not the clock.
    gives(answer({ push: { speed: step.minimum }, outcome: "step" }));
    gives(answer({ push: { speed: step.maximum }, outcome: "step" }));
    refused(answer({ push: { speed: fall.minimum }, outcome: "step" }), "props.outcome");
    gives(answer({ push: { speed: step.minimum * 0.99 }, outcome: "absorb" }));
    // A hard push steps: the feet absorb only up to where a step begins, in
    // the impulse's own unit when an impulse is stated.
    const absorbed = range({ impulse: { x: 0, y: 0, z: 80 }, outcome: "absorb" });
    assert.equal(absorbed.unit, "N s");
    assert.equal(absorbed.minimum, 0);
    assert.ok(absorbed.maximum !== null && 0 < absorbed.maximum && absorbed.maximum < 80);
    gives(answer({ impulse: { x: 0, y: 0, z: absorbed.maximum }, outcome: "absorb" }));
  });

  test("refuses a push it cannot answer", () => {
    refused(answer({ push: { speed: 1 }, impulse: { x: 0, y: 0, z: -40 } }), "props.push");
    refused(answer({}), "props.impulse");
    refused(answer({ push: { speed: 0.05 }, outcome: "drawn" }), "props.outcome");
    refused(answer({ push: { speed: 30 } }), "props.outcome");
  });

  test("the time law ends an answer the body settles from as the push lands where it lands", () => {
    // A capture point moved less than IHMC's standing error is done at once
    // (`TransferToStandingState.isDone`): the answer is absorbed, not refused.
    const time = (
      extra: Partial<IAutoMovieMotionHumanForce.IRespond>,
      from: IAutoMovieMotionHumanActionContext = context,
    ) => timeAnswerForce(from, { start: "start", end: "end", ...extra }, "answer");
    for (const props of [{ push: { speed: 0.05 } }, { impulse: { x: 0, y: 0, z: 5 } }]) {
      const settled = requireMotionValue(time(props));
      assert.equal(settled.seconds, 0);
      assert.deepEqual(settled.events, []);
    }
    // A film impulse that settles as it lands ends the answer at its landing.
    const later = requireMotionValue(
      time({}, {
        ...motionActionContext(body, {}),
        forces: (start: number, end: number): readonly IAutoMovieMotionHumanImpulse[] =>
          start <= 0.5 && 0.5 < end
            ? [{
                kind: "impulse",
                subject: "a",
                at: { type: "region", region: "sternum" },
                time: 0.5,
                impulse: { x: 0, y: 0, z: 5 },
              }]
            : [],
      }),
    );
    assert.equal(later.seconds, 0.5);
    // A push that moves it farther lasts until it settles.
    assert.ok(requireMotionValue(time({ push: { speed: 0.3 } })).seconds > 0);
  });

  test("answers the film's first impulse within the answer where it lands, summed on one second", () => {
    const hit = (time: number, x: number): IAutoMovieMotionHumanImpulse => ({
      kind: "impulse",
      subject: "a",
      at: { type: "region", region: "sternum" },
      time,
      impulse: { x, y: 0, z: 0 },
    });
    // The force reader of a performance: film seconds, its span holding its start.
    const film = (
      offset: number,
      impulses: readonly IAutoMovieMotionHumanImpulse[],
    ): IAutoMovieMotionHumanActionContext => ({
      ...motionActionContext(body, {}, { offset }),
      forces: (start: number, end: number) =>
        impulses.filter(({ time }) => offset + start <= time && time < offset + end),
    });
    const stated = requireMotionValue(
      answer({ impulse: { x: 80, y: 0, z: 0 }, outcome: "step" }),
    );
    // Two impulses landing together at the start answer as their sum, and a
    // later one is left to a later answer.
    const landed = requireMotionValue(
      answer({ outcome: "step" }, film(0, [hit(0, 30), hit(0, 50), hit(1, -500)])),
    );
    assert.deepEqual(landed.events, stated.events);
    assert.deepEqual(posture(landed)(END), posture(stated)(END));
    // One landing after the start is met where it lands.
    const later = requireMotionValue(
      answer({ outcome: "step" }, film(0, [hit(0.5, 80)])),
    );
    shifted(later, stated, 0.5);
    // The reader decides once, on film seconds, which span an impulse lands
    // in: one at an action's offset lands at its start.
    shifted(requireMotionValue(answer({ outcome: "step" }, film(0.1, [hit(0.1, 80)]))), stated, 0);
    // An impulse that lands while the body waits is not met a second later.
    const waiting = film(0, [hit(0.1, 80)]);
    const waited = prepareAnswerForce(
      waiting,
      requireMotionValue(
        prepareAuthoredHumanPhaseSequenceResult(waiting, {
          phases: [
            { name: "wait", length: 1, fixed: true, event: false },
            { name: "answer", length: END, fixed: true, event: false },
          ],
        }),
      ),
      { start: "answer", end: "end", outcome: "step" },
      "answer",
    );
    refused(waited, "props.impulse");
    assert.ok(!waited.success);
    assert.equal(waited.errors[0]!.value, 0.1);
    refused(answer({ outcome: "step" }, film(0, [])), "props.impulse");
  });

  /** The same events as another answer's, later by a push's delay. */
  function shifted(
    part: IAutoMovieMotionHumanPreparedPart,
    stated: IAutoMovieMotionHumanPreparedPart,
    delay: number,
  ): void {
    assert.deepEqual(
      part.events.map(({ name }) => name),
      stated.events.map(({ name }) => name),
    );
    part.events.forEach(({ time }, i) =>
      assert.ok(Math.abs(time - delay - stated.events[i]!.time) < 1e-12, `${time} s`),
    );
  }

  function answer(
    props: Partial<IAutoMovieMotionHumanForce.IRespond<"start" | "end">>,
    from: IAutoMovieMotionHumanActionContext = context,
  ): ReturnType<typeof prepareAnswerForce> {
    return prepareAnswerForce(
      from,
      requireMotionValue(
        prepareAuthoredHumanPhaseSequenceResult(from, {
          phases: [{ name: "answer", length: END, fixed: true, event: false }],
        }),
      ),
      { start: "start", end: "end", ...props },
      "answer",
    );
  }

  function posture(
    part: IAutoMovieMotionHumanPreparedPart,
  ): (t: number) => IAutoMovieMotionHumanPosture {
    const track: IAutoMovieMotionHumanPreparedTrack = part.tracks[0]!;
    assert.equal(track.type, "posture");
    return (t: number) => (track as Extract<typeof track, { type: "posture" }>).read(t);
  }

  /** The push gives the outcome asked: nothing refuses the outcome. */
  function gives(result: ReturnType<typeof prepareAnswerForce>): void {
    if (result.success) return;
    assert.deepEqual(
      result.errors.filter(
        (error: IAutoMovieMotionError): boolean => error.axis === "answer.props.outcome",
      ),
      [],
    );
  }

  function refused(result: ReturnType<typeof prepareAnswerForce>, axis: string): void {
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((error: IAutoMovieMotionError): string => error.axis),
      [`answer.${axis}`],
    );
  }
});
