import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineText,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRopeDescend,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanRopeRope } from "../internal/locomotion/traversal/humanRopeRope";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Both palms and the foot lock travel together on a fixed bar at a capped speed.
 *
 * Scenarios:
 * 1. Enter from a placed mount and observe the body and all four contacts on shuffled film samples.
 * 2. The slide keeps bearing without fixed grip custody and ends above the floor with a held successor.
 * 3. Missing or infeasible distance, zero speed and an unsupported entry are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the admitted pose, sliding support, rate cap and refused boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Places the mount, typed slide and successor through public Chain and Performance and reads the displayed root, grip sockets and feet.
 * @evidence contracts/development/testing.md#independent-expectations Uses a fixed vertical world line and the closed-form stop-to-stop displacement, with an independently measured midpoint rate and terminal pose.
 */
export async function test_motions_rope_fast_slide(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const line: IAutoMovieVector3 = { x: 0, y: 1.7, z: 0.28 };
  const rope: IAutoMovieMotionHumanProp = {
    subject: "rope",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    fixed: true,
    affordances: [
      testAffordance(
        "line",
        "bar",
        line,
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
        { length: 3.4 },
      ),
    ],
  };
  const subject: string = "climber";
  const distance: number = 0.06;
  const speed: number = 0.4;
  const params: IAutoMovieMotionHumanRopeDescend = {
    kind: "descend",
    rope: rope.subject,
    line: "line",
    style: "fastRope",
    speed,
    distance,
  };
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "paired-slide",
    performers: [{
      subject, body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [rope],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "mount", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "course", length: 7, fixed: true, event: false }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanBase.climb(context, {
            route: {
              type: "rope", line: { type: "site", entity: rope.subject, site: "line" }, rise: 0.16,
            },
            phases, start: "start", end: "end",
          }),
          parts: [],
        });
      },
    }).play({ name: "slide", params, template: humanRopeRope }).play({
      name: "stop", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "hold", length: 0.3, fixed: true, event: false }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases, base: AutoMovieMotionHumanBase.entered(context, { phases }), parts: [],
        });
      },
    }).node,
  });

  const [mount, slide, next] = take.segments(subject);
  assert.ok(mount !== undefined && slide !== undefined && next !== undefined);
  const end: number = slide.motion.end;
  assert.ok(nclose(end, (15 * distance) / (8 * speed), 1e-9));
  assert.ok(nclose(next.offset, slide.offset + end, 1e-9));
  assert.equal(slide.context.entry.base.kind, "hanging");
  assert.equal(next.context.entry.base.kind, "hanging");
  assert.equal(slide.motion.contacts.length, 4);
  assert.deepEqual(
    slide.motion.contacts.map(({ part }) => part).sort(
      AutoMovieEngineText.compareCodeUnits,
    ),
    ["leftFoot", "leftHand", "rightFoot", "rightHand"],
  );
  assert.ok(slide.motion.contacts.every((contact): boolean =>
    contact.kind === "bear" && contact.start === 0 && contact.end === 1 &&
    contact.support.kind === "prop" && contact.support.subject === rope.subject &&
    contact.support.affordance === params.line && contact.support.point === undefined &&
    contact.support.carries === false,
  ));
  assert.equal(next.context.entry.supports.length, 4);
  assert.ok(
    next.context.entry.supports.every(({ kind }): boolean => kind === "bear"),
  );

  const bones: (t: number) => IAutoMovieResolvedBones = take.bones(subject);
  const pose: (t: number) => IAutoMoviePose = take.pose(subject);
  const left = AutoMovieMotionHumanObject.prepareGrip(body, { side: "left" });
  const right = AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" });
  const opening: IAutoMovieVector3[] = stations(slide.offset);
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  const failures: string[] = [];
  for (const ratio of [0.8, 0.25, 1, 0.5, 0, 0.75, 0.25]) {
    const actual: IAutoMovieVector3[] = stations(slide.offset + ratio * end);
    const expected: number = distance * ratio ** 3 * (10 - 15 * ratio + 6 * ratio ** 2);
    for (let index: number = 0; index < actual.length; index++) {
      const from: IAutoMovieVector3 = opening[index]!;
      const goal: IAutoMovieVector3 = { ...from, y: from.y - expected };
      if (!vclose(actual[index]!, goal, 1e-6)) failures.push(`station ${index} at ${ratio} misses ${JSON.stringify(goal)}`);
    }
    for (const palm of actual.slice(1, 3))
      if (Math.hypot(palm.x - line.x, palm.z - line.z) > tolerance)
        failures.push(`a displayed grip misses the bar at ${ratio}`);
    const lock: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(actual[3]!, actual[4]!)(
      0.5,
    );
    if (Math.hypot(lock.x - line.x, lock.z - line.z) > tolerance)
      failures.push(`the foot lock misses the bar at ${ratio}`);
    if (!(actual[3]!.y > tolerance && actual[4]!.y > tolerance))
      failures.push(`a displayed foot reaches the floor at ${ratio}`);
  }
  assert.deepEqual(failures, []);
  const dt: number = end / 1000;
  const mid: number = slide.offset + end / 2;
  const measured: number = (stations(mid - dt)[0]!.y - stations(mid + dt)[0]!.y) / (2 * dt);
  assert.ok(nclose(measured, speed, 1e-5));
  assert.ok(
    AutoMovieEngineVector3.length(next.context.entry.velocity.linear) < 1e-4,
  );
  const terminal: IAutoMovieVector3[] = stations(next.offset);
  stations(next.offset + 0.2).forEach((point, index): void => {
    assert.ok(vclose(point, terminal[index]!, 1e-6));
  });

  for (const [changes, axis] of [
    [{ distance: undefined }, "distance"],
    [{ distance: 0 }, "distance"],
    [{ distance: 4 }, "distance"],
    [{ speed: 0 }, "speed"],
  ] as const)
    assert.throws(
      () => humanRopeRope({ ...slide.context, params: { ...params, ...changes } }),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === axis,
    );
  assert.throws(
    () => humanRopeRope({ ...mount.context, params }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "base",
  );

  function stations(t: number): IAutoMovieVector3[] {
    const frame: IAutoMovieResolvedBones = bones(t);
    return [
      pose(t).root!.translation,
      left(frame).position,
      right(frame).position,
      frame[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
      frame[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
    ];
  }
}
