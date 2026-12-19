import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareAssembleSelectedHumanPosture } from "../../body-kinematics/prepareAssembleSelectedHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { evaluatorPrepareRead } from "../../evaluator/evaluatorPrepareRead";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { preparedMotion } from "../../test/motions/preparedMotion";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { measureFlight } from "./measureFlight";
import { measureFlightTakeoffRelease } from "./measureFlightTakeoffRelease";
import { planFlightTakeoff } from "./planFlightTakeoff";
import { prepareFlight } from "./prepareFlight";
import { prepareFlightLandFoot } from "./prepareFlightLandFoot";
import { prepareFlightTakeoff } from "./prepareFlightTakeoff";

const PUSH: number = 0.4;
const APEX: number = 0.4;

describe("prepareFlightTakeoff", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  const course: IAutoMovieMotionHumanFlightCourse = {
    type: "course",
    start: "support",
    apex: APEX,
  };
  const takeoff: IAutoMovieMotionHumanFlight.ITakeoff<string> = {
    start: "push",
    time: "air",
    feet: "both",
    launch: course,
  };
  const flight: IAutoMovieMotionHumanFlight.IAirborne<string> = {
    start: "air",
    end: "end",
    launch: course,
    landing: "feet",
  };
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("leaves with the course's launch, the root raised by the heels", () => {
    const release = measureFlightTakeoffRelease(context, takeoff, { start: 0, time: PUSH }, "takeoff");
    assert.ok(release.success, JSON.stringify(release));
    const w: number = Math.sqrt(2 * AutoMovieCoreGravity.STANDARD * APEX);
    assert.ok(Math.abs(release.value.velocity.y - w) < 1e-12);
    assert.equal(release.value.velocity.x, 0);
    // Straight up, the legs keep their span and the heels lift the ankles.
    const rise: number = release.value.position.y - context.entry.posture.root.y;
    assert.ok(rise > 0.01 && rise < 0.1, `${rise} m`);
  });

  test("flies the course's time from its release when it lands on its feet", () => {
    const release = requireMotionValue(
      measureFlightTakeoffRelease(context, takeoff, { start: 0, time: PUSH }, "takeoff"),
    );
    const timed = measureFlight(context, flight, release, "flight");
    assert.ok(timed.success, JSON.stringify(timed));
    const w: number = Math.sqrt(2 * AutoMovieCoreGravity.STANDARD * APEX);
    assert.ok(Math.abs(timed.value.seconds - (2 * w) / AutoMovieCoreGravity.STANDARD) < 1e-9);
    assert.deepEqual(timed.value.events.map((event) => event.name), ["apex"]);
  });

  test("plays the push into the release and the flight back to its height", () => {
    const release = requireMotionValue(
      measureFlightTakeoffRelease(context, takeoff, { start: 0, time: PUSH }, "takeoff"),
    );
    const seconds: number = requireMotionValue(measureFlight(context, flight, release, "flight")).seconds;
    const phases = requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "push", length: PUSH, fixed: true, event: false },
        { name: "air", length: seconds, fixed: true },
      ],
    }));
    const pushed = prepareFlightTakeoff(context, phases, takeoff, "takeoff");
    assert.ok(pushed.success, JSON.stringify(pushed));
    assert.deepEqual(pushed.value.events.map((event) => event.name), ["takeoff"]);
    const rest: IAutoMovieMotionHumanPosture = context.entry.posture;
    const read = evaluatorPrepareRead(body, {
      ...preparedMotion.of(pushed.value.tracks),
      end: PUSH + seconds,
    });
    const leaving = read(PUSH, [], undefined, rest).root;
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(leaving[axis] - release.position[axis]) < 1e-9, `${axis} ${leaving[axis]}`);
    // The crouch lowers the root below its stance before it rises.
    assert.ok(read(PUSH * 0.6, [], undefined, rest).root.y < rest.root.y);

    const flown = prepareFlight(context, phases, flight, release, "flight");
    assert.ok(flown.success, JSON.stringify(flown));
    const air = evaluatorPrepareRead(body, {
      ...preparedMotion.of(flown.value.tracks),
      end: PUSH + seconds,
    });
    const landed = air(PUSH + seconds, [], undefined, rest).root;
    assert.ok(Math.abs(landed.y - release.position.y) < 1e-9, `${landed.y}`);
  });

  test("brings the balls the push leaves on back to the takeoff level", () => {
    const release = requireMotionValue(
      measureFlightTakeoffRelease(context, takeoff, { start: 0, time: PUSH }, "takeoff"),
    );
    const seconds: number = requireMotionValue(measureFlight(context, flight, release, "flight")).seconds;
    const phases = requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "push", length: PUSH, fixed: true, event: false },
        { name: "air", length: seconds, fixed: true },
      ],
    }));
    const pushed = requireMotionValue(prepareFlightTakeoff(context, phases, takeoff, "takeoff"));
    const flown = requireMotionValue(
      prepareFlight({ ...context, beneath: [pushed] }, phases, flight, release, "flight"),
    );
    const read = evaluatorPrepareRead(body, {
      ...preparedMotion.of([...pushed.tracks, ...flown.tracks]),
      end: PUSH + seconds,
    });
    const balls = (time: number): number[] => {
      const bones = preparePoseBones(body)(
        prepareAssembleSelectedHumanPosture(body, body.skeleton.bones)(read(time, [], undefined, context.entry.posture)).pose,
      );
      return (["ballLeft", "ballRight"] as const).map((socket) => {
        const frame = body.surfaces.sockets[socket];
        return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
          bones[AutoMovieCoreBoneIndex[frame.bone]]!,
        ).y;
      });
    };
    for (const time of [PUSH, PUSH + seconds])
      for (const y of balls(time))
        assert.ok(Math.abs(y) <= AutoMovieCoreFilmTolerance.SITE, `${time} s: ball at ${y} m`);
    // The landing takes those balls and lowers the raised heels about them.
    const foot = prepareFlightLandFoot(context, {
      posture: read(PUSH + seconds, [], undefined, context.entry.posture),
      plane: 0,
      time: PUSH + seconds,
    }, "land.target");
    for (const side of ["left", "right"] as const) {
      const placed = foot(side);
      assert.ok(placed.success, JSON.stringify(placed));
      assert.ok(placed.value.touch !== undefined);
    }
  });

  test("shows the same body on both sides of the release", () => {
    const release = requireMotionValue(
      measureFlightTakeoffRelease(context, takeoff, { start: 0, time: PUSH }, "takeoff"),
    );
    const seconds: number = requireMotionValue(measureFlight(context, flight, release, "flight")).seconds;
    const phases = requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "push", length: PUSH, fixed: true, event: false },
        { name: "air", length: seconds, fixed: true },
      ],
    }));
    const pushed = requireMotionValue(prepareFlightTakeoff(context, phases, takeoff, "takeoff"));
    const flown = requireMotionValue(
      prepareFlight({ ...context, beneath: [pushed] }, phases, flight, release, "flight"),
    );
    // The display reads the act with nothing beneath it.
    const read = evaluatorPrepareRead(body, {
      ...preparedMotion.of([...pushed.tracks, ...flown.tracks]),
      end: PUSH + seconds,
    });
    const before = read(PUSH - 1e-4, []).joints;
    const after = read(PUSH + 1e-4, []).joints;
    for (const bone of new Set([...Object.keys(before), ...Object.keys(after)]) as Set<keyof typeof before>)
      for (const axis of [0, 1, 2] as const) {
        const a: number = before[bone]?.[axis] ?? 0;
        const b: number = after[bone]?.[axis] ?? 0;
        assert.ok(Math.abs(a - b) < 0.5, `${bone}[${axis}] ${a} -> ${b}`);
      }
  });

  test("refuses a push off one foot until a service exists", () => {
    const refused = measureFlightTakeoffRelease(
      context,
      { ...takeoff, feet: "left" },
      { start: 0, time: PUSH },
      "takeoff",
    );
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "takeoff.feet");
  });

  test("reads an explicit support and refuses one the feet do not stand on", () => {
    const declared = planFlightTakeoff(
      context,
      { ...takeoff, support: { kind: "ground", height: 0 } },
      { start: 0, time: PUSH },
      "takeoff",
    );
    assert.ok(declared.success, JSON.stringify(declared));
    assert.deepEqual(declared.value.supports.left, { kind: "ground", height: 0 });
    assert.deepEqual(declared.value.supports.right, { kind: "ground", height: 0 });
    for (const support of [
      { kind: "ground" as const, height: 0.2 },
      { kind: "prop" as const, subject: "mat" },
    ]) {
      const refused = planFlightTakeoff(
        context,
        { ...takeoff, support },
        { start: 0, time: PUSH },
        "takeoff",
      );
      assert.ok(!refused.success);
      assert.equal(refused.errors[0]!.kind, "base");
      assert.equal(refused.errors[0]!.axis, "support");
    }
  });
});
