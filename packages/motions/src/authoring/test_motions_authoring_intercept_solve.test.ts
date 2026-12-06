import type {
  AutoMovieHumanSide,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanIntercept,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { observeThrownValue } from "../../../../tooling/test-runner/src/support/motions/observeThrownValue";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The intercept solve meets a ballistic ball where its path enters a hand's
 * reach in time, pins a stated second or refuses it, and reads the partner's
 * launch.
 *
 * The ball flies a closed-form parabola released at the action's start from 8 m
 * ahead, 0.25 m to one side and 1.3 m up, at 10 m/s toward the catcher, rising
 * so it is back at 1.3 m as it crosses the catcher's frontal plane.
 *
 * Scenarios:
 *
 * 1. The earliest meeting lies on the parabola at its second; the reach owner's
 *    measure at the defaults' margin keeps a slack of zero or more there (the
 *    water-polo defect's oracle); the second is no earlier than the skill-timed
 *    aim over the palm's travel; its velocity is the parabola's derivative and
 *    its width the ball's diameter; it reports the margin and the skill ranges
 *    it read. One bracketing step earlier the ball is out of reach or too far
 *    to reach by then.
 * 2. Solving again gives the same meeting, and the mirrored throw is met by the
 *    other hand at the same second.
 * 3. A meeting pinned at that second is returned as is; one pinned at 0.1 s, with
 *    the ball still 7 m away, is refused with `reach` on `at` and the feasible
 *    seconds containing the earliest meeting.
 * 4. A catcher standing 3 m off the path is refused with `reach` on `from`.
 * 5. A base carrying the catcher to the standing catcher's place allows
 *    the same pinned meeting with the same hand travel.
 * 6. An anchor whose action publishes no launch of the ball is refused with
 *    `participant` on `anchor`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the parabola, the reach and timing bounds, the pinned and refused seconds and the partner.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public intercept owner on a context whose ball reader is a closed-form flight, and checks the meeting with the reach and variation owners it composes.
 * @evidence contracts/development/testing.md#independent-expectations The path and its velocity are written from the parabola; the reach bound is the spec's oracle (the reach owner's slack at the meeting); the timing bound is Fitts's skill-timed aim; mirror and refusal cases follow from the geometry.
 */
export async function test_motions_authoring_intercept_solve(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rise: number = (G * ARRIVAL) / 2;
  function path(side: number, seconds: number): IAutoMovieVector3 {
    return {
      x: side * 0.25,
      y: 1.3 + rise * seconds - (G * seconds * seconds) / 2,
      z: 8 - SPEED * seconds,
    };
  }
  function staged(
    side: number,
    at: IAutoMovieVector3,
  ): IAutoMovieMotionHumanActionContext<object> {
    const launch: IAutoMovieMotionPropLaunch = {
      prop: "ball",
      time: 0,
      point: path(side, 0),
      velocity: { x: 0, y: rise, z: -SPEED },
      sphere: { radius: RADIUS, centre: { x: 0, y: 0, z: 0 } },
    };
    function frame(seconds: number): IAutoMovieRigidTransform {
      return {
        position: path(side, Math.max(0, seconds)),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    }
    const reader: IAutoMovieMotionHumanPropReader = {
      prop: { subject: "ball", frame: frame(0), points: {} },
      frame,
      launchAt: (seconds: number): IAutoMovieMotionPropLaunch | undefined =>
        seconds >= 0 && seconds <= 1.5 ? launch : undefined,
      flightApproach: (
        seconds: number,
        before: number,
      ): IAutoMovieMotionHumanPropReader.IFlightApproach => ({
        launch,
        frame: frame(seconds),
        before: frame(before),
        sample: frame,
      }),
    };
    // The thrower's action publishes the one launch (`pass`); another action
    // publishes none (`silent`).
    function placed(
      launches: readonly IAutoMovieMotionPropLaunch[],
    ): IAutoMovieMotionHumanPlacedAction {
      return {
        subject: "b",
        name: "stand",
        family: "stand",
        params: {},
        motion: {
          ...preparedMotion.part(),
          end: 1,
          interrupts: {},
          launches: [...launches],
        },
        offset: 0,
        entryTime: 0,
        end: 1,
      };
    }
    const context: IAutoMovieMotionHumanActionContext<object> =
      motionActionContext(
        body,
        {},
        { at, actions: { pass: placed([launch]), silent: placed([]) } },
      );
    return { ...context, prop: (): IAutoMovieMotionHumanPropReader => reader };
  }
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const context: IAutoMovieMotionHumanActionContext<object> = staged(1, origin);
  const window: IAutoMovieMotionHumanIntercept.ISolve = {
    prop: "ball",
    anchor: "pass",
    start: 0,
    end: 1.2,
  };

  // 1. The earliest meeting against the parabola and the reach bounds.
  const met: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(context, window);
  // The reach owner's own measure at the defaults' margin: the slack the
  // meeting must keep (spec §5.5, defect 2: slack ≥ 0 or a refusal).
  const margin: IAutoMovieMotionGoal.IMargin = {
    type: "bend",
    least: Number(
      AutoMovieMotionHumanDefaults.value(context, { key: "reach.margin" })
        .value,
    ),
  };
  function measure(side: AutoMovieHumanSide) {
    return AutoMovieMotionHumanReach.prepareMeasurePoint(context, {
      limb: side === "left" ? "leftArm" : "rightArm",
      side,
      effector: { type: "hand", side, surface: "palm" },
      margin,
    });
  }
  const measures = { left: measure("left"), right: measure("right") };
  const measured = (side: AutoMovieHumanSide, time: number) => measures[side](
    path(1, time),
  );
  function meetable(side: AutoMovieHumanSide, seconds: number): boolean {
    const reading: IAutoMovieMotionHumanReach.IMeasured = measured(
      side,
      seconds,
    );
    const travel: number = Math.max(0, reading.travel - RADIUS);
    return (
      reading.slack + RADIUS >= 0 &&
      seconds >=
        AutoMovieMotionHumanVariation.accuracy(context, {
          distance: travel,
          target: 2 * RADIUS,
        }).duration
    );
  }
  TestValidator.predicate(
    "the earliest meeting is on the path, within reach and in time",
    vclose(met.point, path(1, met.time), 1e-9) &&
      measured(met.side, met.time).slack + RADIUS >= -1e-9 &&
      met.time + 1e-9 >=
        AutoMovieMotionHumanVariation.accuracy(context, {
          distance: met.reach,
          target: 2 * RADIUS,
        }).duration &&
      vclose(
        met.velocity,
        { x: 0, y: rise - G * met.time, z: -SPEED },
        1e-6,
      ) &&
      nclose(met.width, 2 * RADIUS, 1e-12) &&
      met.defaults.some(
        (use: IAutoMovieMotionHumanDefault.IUse): boolean =>
          use.key === "reach.margin",
      ) &&
      met.variations.length > 0 &&
      !meetable(met.side, met.time - 1 / 240),
  );

  // 2. Determinism and the mirrored throw.
  const again: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(context, window);
  const mirrored: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(staged(-1, origin), window);
  TestValidator.predicate(
    "solving again gives the same meeting, mirrored by the other hand",
    again.time === met.time &&
      vclose(again.point, met.point, 0) &&
      mirrored.side !== met.side &&
      nclose(mirrored.time, met.time, 1e-5),
  );

  // 3. A pinned meeting, and one pinned too early.
  const pinned: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(context, {
      ...window,
      time: met.time,
    });
  TestValidator.predicate(
    "a reachable pinned second is kept",
    pinned.time === met.time && pinned.side === met.side,
  );
  const early: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.solve(context, { ...window, time: 0.1 }),
  ).error;
  TestValidator.predicate(
    "a pinned second with the ball far away is refused with its feasible span",
    early instanceof AutoMovieMotionHumanRefusal &&
      early.kind === "reach" &&
      early.axis === "at" &&
      early.feasible?.kind === "range" &&
      early.feasible.minimum !== null &&
      early.feasible.maximum !== null &&
      early.feasible.minimum <= met.time + 1 / 240 &&
      early.feasible.maximum >= met.time,
  );

  // 4. A catcher off the path.
  const off: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.solve(
      staged(1, { x: 3, y: 0, z: 0 }),
      window,
    ),
  ).error;
  TestValidator.predicate(
    "a catcher 3 m off the path is refused on the window",
    off instanceof AutoMovieMotionHumanRefusal &&
      off.kind === "reach" &&
      off.axis === "from",
  );

  const displaced = staged(1, { x: 3, y: 0, z: 0 });
  const time: number = met.time + 0.02;
  const standing = AutoMovieMotionHumanIntercept.solve(context, {
    ...window,
    time,
  });
  const root = displaced.entry.posture.root;
  const heading = displaced.entry.pose.root!.rotation;
  const carried = AutoMovieMotionHumanIntercept.solve(displaced, {
    ...window,
    time,
    beneath: preparedMotion.part({
      tracks: [
        {
          type: "root",
          start: 0,
          end: window.end,
          position: {
            times: [0, time],
            width: 3,
            degree: 1,
            coefficients: [root.x, -3 / time, root.y, 0, root.z, 0],
          },
          rotation: {
            times: [0, time],
            width: 4,
            degree: 0,
            coefficients: [0, 0, 0],
            origins: [heading.x, heading.y, heading.z, heading.w],
          },
        },
      ],
    }),
  });
  TestValidator.predicate(
    "the arriving base carries the shoulder and the travel reference",
    carried.time === standing.time &&
      carried.side === standing.side &&
      nclose(carried.reach, standing.reach, 1e-7),
  );

  // 6. An anchor whose action publishes no launch of the ball.
  const partner: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.solve(context, {
      ...window,
      anchor: "silent",
    }),
  ).error;
  TestValidator.predicate(
    "a partner with no launch of the ball is refused",
    partner instanceof AutoMovieMotionHumanRefusal &&
      partner.kind === "participant" &&
      partner.axis === "anchor",
  );
}

/** Standard gravity, metres per second squared. */
const G: number = 9.80665;

/** The ball's radius, metres. */
const RADIUS: number = 0.12;

/** The ball's speed toward the catcher, metres per second. */
const SPEED: number = 10;

/** Seconds from the release to the catcher's frontal plane. */
const ARRIVAL: number = 0.8;
