import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCarrying,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";
import { ZERO } from "../internal/reference-frames/ZERO";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

/**
 * The box and level tray share the walk's clock and keep both entry grips.
 *
 * Scenarios:
 *
 * 1. Both rows publish one rigid course from departure to the closing heel
 *    strike, two full-span grip windows and two continuing holds. The stand
 *    cut opens at `arrive` and preserves the grips.
 * 2. An arrival that pitches a box through eight degrees leaves the tray
 *    upright when the same arrival is selected for tray service.
 * 3. The same box with an empty right hand refuses on its right grip site.
 */
describe("carrying rigid load", () => {
  /** Seat the fixture's hands on the handles through the custody command. */
  function gripped(
    body: IAutoMovieMotionHumanBody,
    prop: IAutoMovieMotionHumanProp,
  ): IAutoMovieMotionHumanPosture {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { props: [prop] },
    );
    const phases: IAutoMovieMotionHumanPhases<"start" | "grip" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "grip", length: 1, fixed: true }],
      });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const grips: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanCustody.share(context, {
        phases,
        prop: prop.subject,
        frame: { type: "world", transform: prop.frame },
        path: [{ time: "start", pose: { position: ZERO, rotation: IDENTITY } }],
        holders: [
          { side: "left", site: "left-handle", start: "start" },
          { side: "right", site: "right-handle", start: "start" },
        ],
      });
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base,
        parts: [grips],
      });
    const frame: IAutoMovieMotionFrameSample = {
      transform: prop.frame,
      velocity: ZERO,
      angularVelocity: ZERO,
      acceleration: ZERO,
    };
    return AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(
      0,
      [frame],
      undefined,
      context.entry.posture,
    );
  }

  /** A rigid load with two opposed handles whose spacing fits the fixture. */
  function load(body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanProp {
    const halfWidth: number = body.measure.shoulderHalfWidth;
    const diameter: number = 0.036;
    const affordances: IAutoMovieAffordance[] = (["left", "right"] as const).map(
      (side): IAutoMovieAffordance => ({
        id: `${side}-handle`,
        kind: "bar",
        aperture: diameter,
        symmetry: "round",
        extent: null,
        frame: {
          translation: {
            x: side === "left" ? halfWidth : -halfWidth,
            y: 0,
            z: 0,
          },
          rotation: side === "left" ? { x: 0, y: 1, z: 0, w: 0 } : IDENTITY,
          scale: { x: 1, y: 1, z: 1 },
        },
      }),
    );
    return {
      subject: "load",
      frame: {
        position: {
          x: 0,
          y: (body.measure.waistHeight + body.measure.shoulderHeight) / 2,
          z: 0.36,
        },
        rotation: IDENTITY,
      },
      affordances,
      points: {},
      shapes: [
        {
          id: "handles",
          kind: "capsule",
          material: "steel",
          radius: diameter / 2,
          halfLength: halfWidth + 0.12,
          transform: {
            position: ZERO,
            rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
              x: 0,
              y: 0,
              z: 1,
            })(90),
          },
        },
      ],
    };
  }

  test("The box and level tray share the walk's clock and keep both entry grips", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const prop: IAutoMovieMotionHumanProp = load(body);
    const posture: IAutoMovieMotionHumanPosture = gripped(body, prop);
    const to: IAutoMovieVector3 = { x: 0, y: 0, z: 0.24 };
    const arrival: IAutoMovieRigidTransform = {
      position: { ...prop.frame.position, z: prop.frame.position.z + to.z },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
        8,
      ),
    };
    const params: AutoMovieMotionHumanCarrying.IParams = {
      type: "box",
      prop: prop.subject,
      leftSite: "left-handle",
      rightSite: "right-handle",
      to,
      arrival,
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.IParams> =
      motionActionContext(body, params, {
        posture,
        props: [prop],
        holds: { left: prop.subject, right: prop.subject },
      });
    for (const type of ["box", "tray"] as const) {
      const prepare: typeof AutoMovieMotionHumanCarrying.carryBox =
        type === "box"
          ? AutoMovieMotionHumanCarrying.carryBox
          : AutoMovieMotionHumanCarrying.carryTray;
      const motion: IAutoMovieMotionHumanPrepared = prepare(context);
      const courses: IAutoMovieMotionHumanPreparedProp[] = motion.tracks.filter(
        (track): track is IAutoMovieMotionHumanPreparedProp => track.type === "prop",
      );
      assert.deepEqual(courses.map(({ prop }) => prop), [prop.subject], `${type} course writer`);
      const course: IAutoMovieMotionHumanPreparedProp = courses[0]!;
      const arrivalEvent: number | undefined = motion.events.find(
        ({ name }) => name === "arrive",
      )?.time;
      const lastHeelStrike: number | undefined = motion.events.filter(
        ({ name }) => /HeelStrike/.test(name),
      ).at(-1)?.time;
      assert.ok(arrivalEvent !== undefined &&
          lastHeelStrike !== undefined &&
          course.start === 0 &&
          nclose(course.end, motion.end, 1e-10) &&
          nclose(arrivalEvent, motion.end, 1e-10) &&
          nclose(lastHeelStrike, motion.end, 1e-10), `${type} arrives at the closing heel strike and ends its course there`);
      assert.deepEqual(motion.contacts.flatMap(({ part, kind, start, end, support }) =>
          kind === "grip" && support.kind === "prop"
            ? [[part, support.subject, support.point, start, end]]
            : [],
        ), [
          ["leftHand", prop.subject, "left-handle", 0, 1],
          ["rightHand", prop.subject, "right-handle", 0, 1],
        ], `${type} grip sites and windows`);
      assert.deepEqual(motion.holds.map(({ side, prop, start }) => [side, prop, start]), [
          ["left", prop.subject, 0],
          ["right", prop.subject, 0],
        ], `${type} grips continue`);
      assert.deepEqual(motion.interrupts.stand, [
          {
            window: { start: "arrive", end: 1 },
            kind: "inertialize",
            entry: 0,
            keep: ["grip"],
          },
        ], `${type} cut keeps the grip at arrival`);
      assert.deepEqual(course.rotation.coefficients.some(
          (value: number): boolean => Math.abs(value) > 1e-10,
        ), type === "box", `${type} retains the authored pitch only for the box`);
    }

    const release: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanCarrying.carryBox({
          ...context,
          entry: { ...context.entry, holds: { left: prop.subject } },
        }),
    );
    assert.ok(release?.kind === "affordance" && release.axis === "holders[1].site", "the right grip must already hold the prop");
  });

  /**
   * Pin the two-hand turn in place.
   *
   * Scenarios:
   *
   * 1. A quarter turn to the left within 5 s, held 0.2 s more, ends at 5.2 s
   *    with `arrive` at 5 s, writes one course of the load, keeps both grips
   *    over the whole act and past it, and opens the stand cut at `arrive`
   *    keeping them.
   * 2. A window too short for the turn refuses on `end`, and a nonpositive
   *    window on `seconds`.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the turn's window, its cues, its grips and its refusals.
   * @evidence contracts/development/testing.md#behavioral-verification The public turn is prepared from a gripped standing entry and read only for its cues, prop course, contact windows, holds, cuts and refusals.
   * @evidence contracts/development/testing.md#independent-expectations The cue times follow from the authored window, as the documented clock states.
   */
  test("turns in place with the load kept in both hands", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const prop: IAutoMovieMotionHumanProp = load(body);
    const params: AutoMovieMotionHumanCarrying.ITurn = {
      prop: prop.subject,
      leftSite: "left-handle",
      rightSite: "right-handle",
      facing: { type: "yaw", yaw: 90 },
      seconds: 5,
      hold: 0.2,
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.ITurn> =
      motionActionContext(body, params, {
        posture: gripped(body, prop),
        props: [prop],
        holds: { left: prop.subject, right: prop.subject },
      });
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanCarrying.turn(context);
    assert.ok(nclose(motion.end, 5.2, 1e-9) &&
        nclose(motion.events.find(({ name }) => name === "arrive")?.time ?? -1, 5, 1e-9), "the turn settles at the end of its window and holds");
    assert.deepEqual(motion.tracks.flatMap((track) => (track.type === "prop" ? [track.prop] : [])), [prop.subject], "one course of the load");
    assert.deepEqual(motion.contacts.flatMap(({ part, kind, start, end, support }) =>
        kind === "grip" && support.kind === "prop"
          ? [[part, support.subject, support.point, start, end]]
          : [],
      ), [
        ["leftHand", prop.subject, "left-handle", 0, 1],
        ["rightHand", prop.subject, "right-handle", 0, 1],
      ], "both grips over the whole turn");
    assert.deepEqual(motion.holds.map(({ side, prop }) => [side, prop]), [
        ["left", prop.subject],
        ["right", prop.subject],
      ], "both grips continue");
    assert.ok(motion.interrupts.stand?.every(({ window, keep }) => window.start === "arrive" && keep?.includes("grip")), "the stand cut opens at arrive and keeps the grips");
    for (const [seconds, axis] of [[0.01, "end"], [0, "seconds"]] as const) {
      const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () => AutoMovieMotionHumanCarrying.turn({ ...context, params: { ...params, seconds } }),
      );
      assert.deepEqual([refusal?.kind, refusal?.axis], ["parameter", axis], `a ${seconds} s window`);
    }
  });
});
