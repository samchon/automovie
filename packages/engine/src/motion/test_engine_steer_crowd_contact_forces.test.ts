import { AutoMovieEngineMotionCrowd } from "@automovie/engine";
import type {
  IAutoMovieCrowdAgent,
  IAutoMovieSteerCrowd,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the synthetic disc response through the public crowd trajectory.
 *
 * Scenarios:
 *
 * 1. Discs overlapping by 0.25 m retain ordinary capped steering without
 *    the option. The option adds opposite normal acceleration or slip damping.
 * 2. Discs that only touch receive zero added response. A translated
 *    rectangle gives its contacting disc both outward and tangential response.
 * 3. An off-grid onset preserves the prefix and changes the desired speed for
 *    the suffix. An onset at the final second preserves the unconfigured pass.
 * 4. Negative coefficients and a zero desired speed are refused at ingress.
 * 5. Persistent overlaps confirm in input order. A one-knot overlap is
 *    skipped, and later sustained entries each report their first knot.
 * 6. Three distant pairs include equal summed radii and a larger sum. Each
 *    pair's added outward acceleration follows its own contact depth.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the contact depth, zero-penetration boundary, obstacle motion, onset and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public steering planner with in-memory discs and one translated footprint, then reads its trajectories and contacts.
 * @evidence contracts/development/testing.md#independent-expectations Uses the ordinary acceleration cap, mass-normalized contact terms and closed-form speed relaxation to predict the response.
 */
export function test_engine_steer_crowd_contact_forces(): void {
  function point(x: number, z: number): IAutoMovieVector3 {
    return { x, y: 0, z };
  }
  function disc(
    x: number,
    goal: IAutoMovieVector3,
    z: number = 0,
    radius: number = 0.5,
  ): IAutoMovieCrowdAgent {
    return { at: point(x, z), goal, radius, speed: 1, start: 0 };
  }
  const step: number = 1 / 16384;
  const pair: IAutoMovieSteerCrowd.IProps = {
    agents: [disc(-0.375, point(-0.375, 20)), disc(0.375, point(0.375, -20))],
    start: 0,
    end: step,
    step,
  };
  const zero: IAutoMovieSteerCrowd.IPanic = { body: 0, friction: 0, speed: 1 };
  const body: IAutoMovieSteerCrowd.IPanic = { ...zero, body: 8 };
  const slip: IAutoMovieSteerCrowd.IPanic = { ...zero, friction: 6 };
  const reference: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer(pair);
  const compressed: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer({ ...pair, panic: body });
  const damped: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer({ ...pair, panic: slip });

  const reported: IAutoMovieCrowdAgent.IContact | undefined =
    reference.contacts[0];
  TestValidator.predicate(
    "ordinary steering reports the initial overlap at the first knot",
    reference.contacts.length === 1 &&
      reported !== undefined &&
      reported.agent === 0 &&
      reported.other.kind === "agent" &&
      reported.other.index === 1 &&
      reported.time === pair.start &&
      nclose(reported.depth, 0.25, 1e-12),
  );

  for (const i of [0, 1]) {
    const sign: number = i === 0 ? -1 : 1;
    const without: IAutoMovieVector3 =
      reference.trajectories[i]!.at(step).velocity;
    const withBody: IAutoMovieVector3 =
      compressed.trajectories[i]!.at(step).velocity;
    const withSlip: IAutoMovieVector3 =
      damped.trajectories[i]!.at(step).velocity;
    // Ordinary steering applies its 20 m/s² cap at present overlap. The
    // position cap limits sideways drift to 1.3 * step, and relaxation
    // changes the normal acceleration by less than 0.003 over this step.
    TestValidator.predicate(
      `disc ${i} receives the ordinary capped response when the option is absent`,
      nclose(without.x / step, sign * 20, 0.004),
    );
    // The sign follows the outward normal. The 1.3 m/s cap on each disc
    // changes penetration by at most 2.6 * step over the measured step.
    TestValidator.predicate(
      `disc ${i} receives 8 × 0.25 m/s² along its outward normal`,
      nclose((withBody.x - without.x) / step, sign * 2, 0.004),
    );
    // Each free driving rate is ±2 m/s² at rest. The relative tangent speed
    // grows at 4 m/s², so integrating the opposing term gives 6 × 0.25 × 4 / 2.
    // The 0.02 margin covers the O(step) change in the normalized difference.
    TestValidator.predicate(
      `disc ${i} receives slip damping against its tangential drive`,
      nclose((withSlip.z - without.z) / step ** 2, sign * 3, 0.02),
    );
  }

  const mixed: IAutoMovieSteerCrowd.IProps = {
    ...pair,
    agents: [
      disc(-0.375, point(-0.375, 20)),
      disc(0.375, point(0.375, -20)),
      disc(-0.375, point(-0.375, 70), 50, 0.375),
      disc(0.375, point(0.375, 30), 50, 0.625),
      disc(-0.53125, point(-0.53125, 120), 100),
      disc(0.53125, point(0.53125, 80), 100, 0.625),
    ],
  };
  const mixedReference: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer(mixed);
  const mixedCompressed: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer({ ...mixed, panic: body });
  // The first two pairs overlap by 1 - 0.75 m. The last overlaps by
  // 1.125 - 1.0625 m. Outward acceleration is 8 times each overlap.
  for (const [index, acceleration] of [-2, 2, -2, 2, -0.5, 0.5].entries()) {
    const ordinary: number =
      mixedReference.trajectories[index]!.at(step).velocity.x;
    const compressed: number =
      mixedCompressed.trajectories[index]!.at(step).velocity.x;
    TestValidator.predicate(
      `disc ${index} receives the response for its pair's summed radius`,
      nclose((compressed - ordinary) / step, acceleration, 0.004),
    );
  }

  const tangent: IAutoMovieSteerCrowd.IProps = {
    ...pair,
    agents: [disc(-0.5, point(-0.5, 20)), disc(0.5, point(0.5, 20))],
  };
  const touching: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer(tangent);
  const touchingWithLaw: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer({
      ...tangent,
      panic: { ...body, friction: slip.friction },
    });
  for (const i of [0, 1])
    TestValidator.predicate(
      `disc ${i} gains no contact velocity at zero penetration`,
      vclose(
        touchingWithLaw.trajectories[i]!.at(step).velocity,
        touching.trajectories[i]!.at(step).velocity,
        1e-12,
      ),
    );

  const wall: IAutoMovieSteerCrowd.IProps = {
    ...pair,
    agents: [disc(0.75, point(20, 0))],
    obstacles: [
      {
        footprint: [
          point(-0.5, -2),
          point(0.5, -2),
          point(0.5, 2),
          point(-0.5, 2),
        ],
        motion: (t: number): IAutoMovieCrowdAgent.IObstaclePlacement => ({
          position: point(0, 1.5 * t),
          yaw: 0,
        }),
      },
    ],
  };
  const wallBefore: IAutoMovieVector3 = AutoMovieEngineMotionCrowd.steer(wall)
    .trajectories[0]!.at(step).velocity;
  const wallAfter: IAutoMovieVector3 = AutoMovieEngineMotionCrowd.steer({
    ...wall,
    panic: { ...body, friction: slip.friction },
  }).trajectories[0]!.at(step).velocity;
  // The nearest face is at x=0.5. The disc starts with 0.25 m penetration
  // and -1.5 m/s relative tangent speed. Over one step the cap changes
  // penetration by at most 1.3 * step and its tangent speed by O(step).
  TestValidator.predicate(
    "the wall pushes outward and its translation pulls the contact along",
    nclose((wallAfter.x - wallBefore.x) / step, 2, 0.004) &&
      nclose((wallAfter.z - wallBefore.z) / step, 2.25, 0.004),
  );

  const solo: IAutoMovieSteerCrowd.IProps = {
    agents: [disc(0, point(20, 0))],
    start: 1,
    end: 1.5,
    step: 1 / 64,
  };
  const onset: number = 1 + 25 / 128;
  const prefix: IAutoMovieCrowdAgent.ITrajectory =
    AutoMovieEngineMotionCrowd.steer({ ...solo, end: onset }).trajectories[0]!;
  const switched: IAutoMovieCrowdAgent.ITrajectory =
    AutoMovieEngineMotionCrowd.steer({
      ...solo,
      panic: { ...zero, speed: 1.2, start: onset },
    }).trajectories[0]!;
  for (const t of [onset, onset - 1 / 256, solo.start])
    TestValidator.predicate(
      `the law preserves the pre-onset state at second ${t}`,
      vclose(switched.at(t).position, prefix.at(t).position, 1e-12) &&
        vclose(switched.at(t).velocity, prefix.at(t).velocity, 1e-12),
    );
  const expected: number =
    1.2 + (1 - Math.exp(-2 * (onset - solo.start)) - 1.2) *
      Math.exp(-2 * (solo.end - onset));
  TestValidator.predicate(
    "the suffix relaxes toward the new speed with a 0.5 s time constant",
    nclose(switched.at(solo.end).velocity.x, expected, 1e-7),
  );

  const ignored: IAutoMovieSteerCrowd.IResult = AutoMovieEngineMotionCrowd.steer(
    {
      ...pair,
      panic: { ...body, speed: 1.2, start: pair.end },
    },
  );
  for (const i of [0, 1])
    for (const t of [pair.start, step / 2, pair.end])
      TestValidator.predicate(
        `an onset at the end preserves disc ${i} at second ${t}`,
        vclose(
          ignored.trajectories[i]!.at(t).position,
          reference.trajectories[i]!.at(t).position,
          1e-12,
        ) &&
          vclose(
            ignored.trajectories[i]!.at(t).velocity,
            reference.trajectories[i]!.at(t).velocity,
            1e-12,
          ),
      );

  for (const panic of [
    { ...zero, body: -1 },
    { ...zero, friction: -1 },
    { ...zero, speed: 0 },
  ])
    TestValidator.predicate(
      `refuses coefficients ${panic.body}, ${panic.friction} at speed ${panic.speed}`,
      throwsError(
        () => AutoMovieEngineMotionCrowd.steer({ ...solo, panic }),
        "contact requires",
      ),
    );

  const tick: number = 1 / 8;
  const footprint: readonly IAutoMovieVector3[] = [
    point(-1 / 8, -1 / 2),
    point(1 / 8, -1 / 2),
    point(1 / 8, 1 / 2),
    point(-1 / 8, 1 / 2),
  ];
  const { contacts }: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer({
      agents: [1 / 2, 10, 0, 1 / 4].map(
        (x: number): IAutoMovieCrowdAgent => ({
          ...disc(x, point(x, 0)),
          start: 2,
        }),
      ),
      obstacles: [
        { footprint },
        {
          footprint,
          motion: (t: number): IAutoMovieCrowdAgent.IObstaclePlacement => ({
            position: point(
              t === tick ||
                (3 * tick <= t && t <= 4 * tick) ||
                (7 * tick <= t && t <= 8 * tick)
                ? 0
                : 20,
              0,
            ),
            yaw: 0,
          }),
        },
      ],
      start: 0,
      end: 8 * tick,
      step: tick,
    });
  const expectedContacts: readonly (readonly [
    number,
    IAutoMovieCrowdAgent.IContactOther["kind"],
    number,
    number,
    number,
  ])[] = [
    [0, "agent", 2, 0, 1 / 2],
    [0, "agent", 3, 0, 3 / 4],
    [0, "obstacle", 0, 0, 1 / 8],
    [2, "agent", 3, 0, 3 / 4],
    [2, "obstacle", 0, 0, 5 / 8],
    [3, "obstacle", 0, 0, 3 / 8],
    [0, "obstacle", 1, 3 * tick, 1 / 8],
    [2, "obstacle", 1, 3 * tick, 5 / 8],
    [3, "obstacle", 1, 3 * tick, 3 / 8],
    [0, "obstacle", 1, 7 * tick, 1 / 8],
    [2, "obstacle", 1, 7 * tick, 5 / 8],
    [3, "obstacle", 1, 7 * tick, 3 / 8],
  ];
  TestValidator.predicate(
    "overlap confirmation preserves input order, onset and re-entry",
    contacts.length === expectedContacts.length &&
      contacts.every(({ agent, other, time, depth }, index): boolean => {
        const [a, kind, b, onset, penetration] = expectedContacts[index]!;
        return (
          agent === a &&
          other.kind === kind &&
          other.index === b &&
          nclose(time, onset, 1e-12) &&
          nclose(depth, penetration, 1e-12)
        );
      }),
  );
}
