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

  test("refuses a push it cannot answer", () => {
    refused(answer({ push: { speed: 1 }, impulse: { x: 0, y: 0, z: -40 } }), "props.push");
    refused(answer({}), "props.impulse");
    refused(answer({ push: { speed: 0 } }), "props.push.speed");
    refused(answer({ push: { speed: 0.05 }, outcome: "drawn" }), "props.outcome");
    refused(answer({ push: { speed: 30 } }), "props.outcome");
  });

  test("answers the film's impulses that land at its start as their sum", () => {
    const stated = requireMotionValue(
      answer({ impulse: { x: 80, y: 0, z: 0 }, outcome: "step" }),
    );
    const hit = (time: number, x: number): IAutoMovieMotionHumanImpulse => ({
      kind: "impulse",
      subject: "a",
      at: { type: "region", region: "sternum" },
      time,
      impulse: { x, y: 0, z: 0 },
    });
    const film = (
      impulses: readonly IAutoMovieMotionHumanImpulse[],
    ): IAutoMovieMotionHumanActionContext => ({
      ...context,
      forces: (start: number, end: number) =>
        impulses.filter(({ time }) => start <= time && time < end),
    });
    const landed = requireMotionValue(
      answer({ outcome: "step" }, film([hit(0, 30), hit(0, 50), hit(1, -500)])),
    );
    assert.deepEqual(landed.events, stated.events);
    assert.deepEqual(posture(landed)(END), posture(stated)(END));
    // An impulse that lands after the start is not this answer's push.
    refused(answer({ outcome: "step" }, film([hit(0.5, 80)])), "props.impulse");
  });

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

  function refused(result: ReturnType<typeof prepareAnswerForce>, axis: string): void {
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((error: IAutoMovieMotionError): string => error.axis),
      [`answer.${axis}`],
    );
  }
});
