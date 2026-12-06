import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A complete arc hands its displayed pose and velocity to a separate landing.
 *
 * Scenarios:
 * 1. An authored launch impulse releases the preceding floor support. The
 *    take-off leg shape follows the resulting parabola without foot plants.
 * 2. The next action absorbs the incoming rate on two planted feet and
 *    hands their fixed positions to the following standing action.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both support transitions and the rate passed to the landing.
 * @evidence contracts/development/testing.md#behavioral-verification Places ordinary Flight and Base actions through Performance and reads the displayed poses and supports at both seams.
 * @evidence contracts/development/testing.md#independent-expectations A vertical launch at half gravity times the flight duration returns to its original height with the opposite velocity; planted feet keep their world locations through landing and stance.
 */
export async function test_motions_perform_flight_successor_landing(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const actor = "jumper";
  const takeoff = 0.25;
  const flight = 0.25;
  const absorption = 0.75;
  const touchdown = takeoff + flight;
  const standing = touchdown + absorption;
  const gravity = AutoMovieEngineGravity.STANDARD;
  const speed = (gravity * flight) / 2;
  const show = new AutoMovieMotionHumanPerformance({
    seed: "flight-successor-landing",
    performers: [{
      subject: actor,
      body,
      at: { x: 0.25, y: 0, z: -0.5 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject(actor)
      .play({
        name: "ready",
        params: {},
        template: (context) => {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [{ name: "ready", length: takeoff, fixed: true }],
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base: AutoMovieMotionHumanBase.entered(context, { phases, standing: true }),
            parts: [],
            interrupts: {
              air: [{ kind: "inertialize", window: { start: 1, end: 1 }, entry: 0, blend: 0 }],
            },
          });
        },
      })
      .until({ type: "share", ratio: 1 })
      .play({
        name: "air",
        params: {},
        template: (context) => {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [{ name: "air", length: flight, fixed: true }],
          });
          const posture = {
            ...context.entry.posture,
            joints: Object.fromEntries(context.entry.pose.joints.map((joint) => [
              joint.bone,
              [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0] as const,
            ] as const)),
            limbs: {},
          };
          const base = AutoMovieMotionHumanPose.keys(context, {
            phases,
            channels: ["trunk", "leftLeg", "rightLeg"],
            keys: [{ time: "start", posture }, { time: "end", posture }],
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base,
            parts: [AutoMovieMotionHumanFlight.arc(
              AutoMovieMotionHumanAuthoring.over(context, [base]),
              { phases, start: "start", end: "end", velocity: { x: 0, y: speed, z: 0 } },
            )],
          });
        },
      })
      .play({
        name: "receive",
        params: {},
        template: (context) => {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [{ name: "receive", length: absorption, fixed: true }],
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base: AutoMovieMotionHumanFlight.land(context, {
              phases,
              time: "start",
              end: "end",
              feet: "both",
            }),
            parts: [],
          });
        },
      })
      .play({
        name: "settled",
        params: {},
        template: (context) => {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [{ name: "settled", length: 0.25, fixed: true }],
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base: AutoMovieMotionHumanBase.entered(context, { phases, standing: true }),
            parts: [],
          });
        },
      }).node,
  });
  const { value: read } = AutoMovieMotionHumanRefusal.unwrap(
    show.frame({
      people: [
        {
          subject: actor,
          pose: true,
          bones: ["leftFoot", "rightFoot"],
          contacts: true,
        },
      ],
    }),
  );
  const at = (time: number) => read(time).people[0]!;
  const height = (time: number): number => at(time).pose!.root!.translation.y;
  type Support = [
    IAutoMovieMotionHumanPreparedContact["part"],
    IAutoMovieMotionHumanPreparedContact["kind"],
    IAutoMovieMotionHumanPreparedContact["support"]["kind"],
  ];
  const supports = (time: number): Support[] => at(time).contacts!.active.map(
    ({ window: { contact } }): Support => [
      contact.part,
      contact.kind,
      contact.support.kind,
    ],
  );
  const delta = 0.0001;
  const origin = height(takeoff - delta);
  const tolerance = AutoMovieEngineFilmTolerance.REFINEMENT;
  const inferred = (time: number): number => origin + (speed - gravity * time / 2) * time;
  const flightTimes = [0.18, 0.02, flight / 2];
  const flightErrors = flightTimes.map(
    (t) => height(takeoff + t) - inferred(t),
  );
  const landed = height(touchdown);
  const rate = (height(touchdown + delta) - landed) / delta;
  const plants: Support[] = [
    ["leftFoot", "plant", "ground"],
    ["rightFoot", "plant", "ground"],
  ];
  const windows = [takeoff - delta, takeoff, touchdown - delta, touchdown, standing].map(
    supports,
  );
  const feet = at(takeoff - delta).bones!;
  const slips = [takeoff, touchdown - delta, touchdown, touchdown + 0.1, standing, standing + 0.1].map((t) => {
    const posed = at(t).bones!;
    return Math.max(...([AutoMovieEngineBoneIndex.leftFoot, AutoMovieEngineBoneIndex.rightFoot] as const).map((foot) =>
      AutoMovieEngineVector3.distance(posed[foot]!.worldPosition, feet[foot]!.worldPosition),
    ));
  });
  TestValidator.equals(
    `flight errors ${flightErrors.join(", ")} m, touchdown rate ${rate} m/s, foot slips ${slips.join(", ")} m`,
    {
      parabola: flightErrors.every((error) => Math.abs(error) <= tolerance),
      seamless: nclose(height(takeoff), origin, tolerance) && nclose(landed, origin, tolerance),
      absorption: nclose(rate, -speed, 0.005) && height(touchdown + 0.1) < origin - 0.02,
      fixedFeet: slips.every((slip) => slip <= tolerance),
      windows,
    },
    {
      parabola: true,
      seamless: true,
      absorption: true,
      fixedFeet: true,
      windows: [plants, [], [], plants, plants],
    },
  );
}
