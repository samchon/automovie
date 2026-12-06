import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanIntercept,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareReadPreparedVector } from "../internal/prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { observeThrownValue } from "../../../../tooling/test-runner/src/support/motions/observeThrownValue";
import { preparedCurve } from "../../../../tooling/test-runner/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/** The meeting second, since the action's start. */
const CONTACT: number = 0.5;

/** The goal the right hand holds at the meeting, world metres. */
const HELD: IAutoMovieVector3 = { x: -0.2, y: 1.3, z: 0.45 };

/**
 * The give carries a hand's goal along the incoming velocity and back by the
 * damped oscillator within film refinement, never past the give's depth, and
 * reports where the momentum is spent.
 *
 * Scenarios:
 *
 * 1. A slow ball (0.3 m/s along -Z) gives at its own speed: at every second after
 *    the meeting the right arm's goal is moved by `v e^(-ζωt) sin(ω_d t) / ω_d`
 *    along -Z within film refinement, with the defaults' frequency and
 *    damping, and is untouched before the meeting.
 * 2. A fast ball (25 m/s) gives at the rate whose excursion just reaches
 *    `give.depth`, so the farthest goal lies exactly that far from the held
 *    place; reading the seconds in reverse order gives the same goals.
 * 3. `secured` falls where the excursion turns, `atan2(ω_d, ζω) / ω_d` after the
 *    meeting; the part reports the three give defaults with the meeting's own
 *    defaults and skill ranges; and its weight falls over the response's 2 %
 *    settling time, `ln(50) / ζω`.
 * 4. A give ending at the meeting is refused with `parameter` on `until`, and a
 *    hand with no goal at the meeting is refused with `parameter` on `sides[0]`
 *    when the act prepares.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the slow and fast balls, the depth bound, the turning point and both refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public give part's position curve and events on a posture whose arm holds a goal.
 * @evidence contracts/development/testing.md#independent-expectations The displacement and turning point are the underdamped oscillator's closed form with the frequency, damping and depth read from the defaults table; the depth bound follows from linearity in the initial rate.
 */
export async function test_motions_authoring_intercept_give(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const initial = motionActionContext(body, {});
  const hold = preparedMotion.part({
    tracks: [
      {
        type: "limb",
        limb: "rightArm",
        start: 0,
        end: 2,
        position: preparedCurve.held(HELD.x, HELD.y, HELD.z),
        rotation: preparedCurve.yaw(2, 0),
        swivel: preparedCurve.held(0),
        twist: preparedCurve.held(0),
      },
    ],
  });
  const context = AutoMovieMotionHumanAuthoring.over(initial, [hold]);
  const phases: IAutoMovieMotionHumanPhases<
    "reach" | "contact" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "reach", length: CONTACT, fixed: true },
      { name: "contact", length: 0.6, fixed: true },
    ],
  });
  function number(
    key: "give.frequency" | "give.damping" | "give.depth",
  ): number {
    const value: IAutoMovieMotionHumanDefault.Value =
      AutoMovieMotionHumanDefaults.value(context, { key }).value;
    return typeof value === "number" ? value : NaN;
  }
  const w: number = 2 * Math.PI * number("give.frequency");
  const zeta: number = number("give.damping");
  const depth: number = number("give.depth");
  const wd: number = w * Math.sqrt(1 - zeta * zeta);
  const turn: number = Math.atan2(wd, zeta * w) / wd;
  function unit(t: number): number {
    return (Math.exp(-zeta * w * t) * Math.sin(wd * t)) / wd;
  }
  // What a solve read, which the give's part must carry on.
  const margin: IAutoMovieMotionHumanDefault.IUse =
    AutoMovieMotionHumanDefaults.value(context, { key: "reach.margin" }).use;
  const aim: IAutoMovieMotionHumanVariation.IUse = {
    key: "probe.aim",
    value: 0.4,
    source: { type: "provisional", missing: "a probe of the solve's report" },
  };
  function meeting(speed: number): IAutoMovieMotionHumanIntercept.IIntercept {
    return {
      time: CONTACT,
      point: HELD,
      side: "right",
      velocity: { x: 0, y: 0, z: -speed },
      reach: 0.4,
      width: 0.24,
      defaults: [margin],
      variations: [aim],
    };
  }
  function trajectory(part: IAutoMovieMotionHumanPreparedPart) {
    const track = part.tracks.find(
      (candidate) => candidate.type === "limb" && candidate.limb === "rightArm",
    );
    if (track?.type !== "limb") throw new Error("The give must move the held right arm");
    return {
      position: prepareReadPreparedVector(track.position),
      weight: track.weight,
    };
  }
  const seconds: readonly number[] = [
    0.3,
    ...Array.from({ length: 61 }, (_, i): number => CONTACT + i / 100),
  ];

  // 1. A slow ball gives at its own speed.
  const slow: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanIntercept.give(context, {
      phases,
      sides: ["right"],
      intercept: meeting(0.3),
    });
  const slowGoal = trajectory(slow);
  TestValidator.predicate(
    "a slow ball's give is the oscillator at the ball's speed",
    seconds.every((s: number): boolean =>
      // The track's target before the influence weighs it.
      s <= CONTACT
        ? vclose(slowGoal.position(s), HELD, 0)
        : vclose(
            slowGoal.position(s),
            { ...HELD, z: HELD.z - 0.3 * unit(s - CONTACT) },
            AutoMovieEngineFilmTolerance.REFINEMENT,
          ),
    ),
  );

  // 2. A fast ball gives no farther than the depth, in any read order.
  const fast: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanIntercept.give(context, {
      phases,
      sides: ["right"],
      intercept: meeting(25),
    });
  const fastGoal = trajectory(fast);
  const cappedSpeed: number = depth / unit(turn);
  const forward: IAutoMovieVector3[] = seconds.map(
    (s: number): IAutoMovieVector3 => fastGoal.position(s),
  );
  const backward: IAutoMovieVector3[] = [...seconds]
    .reverse()
    .map((s: number): IAutoMovieVector3 => fastGoal.position(s))
    .reverse();
  TestValidator.predicate(
    "a fast ball's farthest give is the depth, the same in any read order",
    nclose(
      AutoMovieEngineVector3.distance(fastGoal.position(CONTACT + turn), HELD),
      depth,
      1e-12,
    ) &&
      forward.every(
        (point: IAutoMovieVector3, i: number): boolean =>
          AutoMovieEngineVector3.distance(point, HELD) <= depth + 1e-12 &&
          vclose(
            point,
            {
              ...HELD,
              z: HELD.z - cappedSpeed * unit(Math.max(0, seconds[i]! - CONTACT)),
            },
            AutoMovieEngineFilmTolerance.REFINEMENT,
          ) &&
          vclose(point, backward[i]!, 0),
      ),
  );

  // 3. The turning point and the defaults report.
  const secured: IAutoMovieMotionEvent | undefined = fast.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "secured",
  );
  TestValidator.predicate(
    "`secured` is the excursion's turning point and the defaults are reported",
    secured !== undefined &&
      nclose(secured.time, CONTACT + turn, 1e-12) &&
      ["give.frequency", "give.damping", "give.depth", "reach.margin"].every(
        (key: string): boolean =>
          fast.defaults.some(
            (use: IAutoMovieMotionHumanDefault.IUse): boolean =>
              use.key === key,
          ),
      ) &&
      fast.variations?.length === 1 &&
      fast.variations[0] === aim,
  );

  // The weight falls over the 2 % settling time of the underdamped
  // response, ln(50) / ζω, shorter here than the 0.6 s window.
  TestValidator.predicate(
    "the give's weight falls over its settling time",
    nclose(
      phases.end - fastGoal.weight!.times.at(-2)!,
      Math.min(0.6, Math.log(50) / (zeta * w)),
      1e-12,
    ),
  );

  // 4. Refusals.
  const late: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.give(context, {
      phases,
      sides: ["right"],
      intercept: meeting(5),
      end: "reach",
    }),
  ).error;
  const empty: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.give(initial, {
      phases,
      sides: ["right"],
      intercept: meeting(0.3),
    }),
  ).error;
  TestValidator.predicate(
    "a give ending at the meeting and a hand with no goal are refused",
    late instanceof AutoMovieMotionHumanRefusal &&
      late.kind === "parameter" &&
      late.axis === "until" &&
      empty instanceof AutoMovieMotionHumanRefusal &&
      empty.kind === "parameter" &&
      empty.axis === "sides[0]",
  );
}
