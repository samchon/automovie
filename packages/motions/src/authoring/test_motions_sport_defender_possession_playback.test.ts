import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { ballPossessions } from "../../../../tooling/test-runner/src/support/motions/ballPossessions";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { stockCourtBall } from "../../../../tooling/test-runner/src/support/motions/stockCourtBall";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A defender's loose ball and completed rebound have distinct played custody.
 *
 * Scenarios:
 *
 * 1. Both variants read the initial stock basketball in the right hand, then
 *    release it on the authored cue. The first contact is a floor bounce at
 *    the ballistic root for the ball's material radius.
 * 2. The rebound variant regains the ball after the bounce and the loose
 *    variant leaves it free. The played frame is continuous at reacquisition
 *    with a still hand and with an authored reach between release and return.
 * 3. Reordering two independent observers leaves the release, flight,
 *    impact and final custody unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify the release, court contact, possible reacquisition and order independence.
 * @evidence contracts/development/testing.md#behavioral-verification Public performance playback exposes custody, the first collision and the displayed stock ball frame.
 * @evidence contracts/development/testing.md#independent-expectations The authored cue times, ballistic fall under gravity and stock spherical collider determine the expected contact and continuity.
 */
export async function test_motions_sport_defender_possession_playback(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const stock = stockCourtBall();
  const sphere = stock.shapes?.find((shape) => shape.kind === "sphere");
  assert.ok(sphere?.kind === "sphere", "the stock ball has a sphere collider");
  const ball = {
    ...stock,
    held: { subject: "defender", side: "right", site: "grip" } as const,
  };
  function cast(subject: string, x: number): IAutoMovieMotionHumanPerformer {
    return {
      subject,
      body,
      at: { x, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "elite" },
    };
  }

  function observe(subject: string): AutoMovieMotionHumanChain {
    return AutoMovieMotionHumanChain.subject(subject).play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: DURATION },
    });
  }

  const first = observe("first");
  const second = observe("second");
  const variants: readonly IRelease[] = [
    { regain: true, moving: false },
    { regain: false, moving: false },
    { regain: true, moving: true },
  ];
  for (const { regain, moving } of variants) {
    const defender = AutoMovieMotionHumanChain.subject("defender").play({
      name: "ballSport",
      anchor: "release",
      template: rebound,
      params: { regain, moving },
    });
    function playTake(reordered: boolean): AutoMovieMotionHumanPerformance {
      return new AutoMovieMotionHumanPerformance({
        seed: "court-witness",
        performers: [cast("defender", 0), cast("first", -3), cast("second", 3)],
        props: [ball],
        composition: defender.with(
          ...(reordered ? [second, first] : [first, second]),
        ).node,
      });
    }

    const take = playTake(false);
    const reorder = playTake(true);
    const played = take.play("ball");
    const reorderedPlay = reorder.play("ball");
    const flight = take.flights("ball")[0];
    const otherFlight = reorder.flights("ball")[0];
    const prop = take.prop("ball");
    const otherProp = reorder.prop("ball");
    const launch = played.events.find((event) => event.kind === "launch");
    const bounce = played.events.find((event) => event.kind === "contact");
    assert.ok(
      flight && otherFlight && launch && bounce,
      "one flight and its impact play",
    );
    TestValidator.predicate(
      "release occurs on the authored cue with airborne custody",
      nclose(take.time({ of: "release", event: "released" }), RELEASE, 1e-10) &&
        nclose(launch.time, RELEASE, 1e-10) &&
        launch.subject === "defender" &&
        launch.velocity.y < 0,
    );
    const groundTime: number =
      (launch.velocity.y +
        Math.sqrt(
          launch.velocity.y ** 2 +
            2 * AutoMovieEngineGravity.STANDARD * (launch.point.y - sphere.radius),
        )) /
      AutoMovieEngineGravity.STANDARD;
    const atContact: IAutoMovieRigidTransform = prop(bounce.time);
    // Playback places the prop origin. Its collider has a centre above that
    // origin in the stock model, carried by the displayed ball's rotation.
    const bottom: number =
      atContact.position.y +
      AutoMovieEngineQuaternion.rotateVectorY(
        atContact.rotation,
        sphere.transform.position,
      ) -
      sphere.radius;
    TestValidator.predicate(
      "the whole sphere makes first contact at court height",
      bounce.struck.kind === "ground" &&
        bounce.outcome === "bounce" &&
        nclose(bounce.time, launch.time + groundTime, 0.003) &&
        nclose(bounce.point.y, 0, 0.003),
    );
    TestValidator.predicate(
      `the displayed sphere's lower edge meets the court (height ${bottom} m)`,
      nclose(bottom, 0, 0.005),
    );
    const custody: string[] = ["hold:defender:false", "launch:defender"];
    if (regain) custody.push("hold:defender:false");
    TestValidator.equals(
      "the played custody",
      ballPossessions(played),
      custody,
    );
    TestValidator.equals(
      "reordering independent actors keeps the possession outcome",
      ballPossessions(reorderedPlay),
      custody,
    );
    const endHold = played.events.find(
      (event) => event.kind === "hold" && event.start > launch.time,
    );
    if (regain) {
      assert.ok(
        endHold?.kind === "hold",
        "the releasing hand regains its ball",
      );
      TestValidator.predicate(
        "the player takes custody only after the bounce without a position jump",
        endHold.subject === "defender" &&
          endHold.hands.join() === "right" &&
          nclose(endHold.start, RECOVERY, 1e-9) &&
          endHold.start > bounce.time &&
          vclose(prop(RECOVERY - 1e-4).position, prop(RECOVERY + 1e-4).position, 0.015) &&
          vclose(prop(RECOVERY).position, flight.frame(RECOVERY).position, 1e-9),
      );
    }
    TestValidator.predicate(
      "placement order keeps the real first contact",
      nclose(otherFlight.launch, flight.launch, 1e-9) &&
        nclose(otherFlight.end, bounce.time, 1e-9) &&
        otherFlight.contact?.struck.kind === "ground" &&
        vclose(otherFlight.contact.point, bounce.point, 1e-8),
    );
    for (const time of [
      RECOVERY + 0.05,
      launch.time + groundTime / 2,
      bounce.time,
    ]) {
      TestValidator.predicate(
        "shuffled playback is independent of the observers' order",
        vclose(prop(time).position, otherProp(time).position, 1e-8),
      );
    }
  }
}
const RELEASE: number = 0.3;
const RECOVERY: number = 0.9;

const DURATION: number = 1.5;

interface IRelease {
  regain: boolean;
  moving: boolean;
}

/** Prepare a downward release, with a timed hand return only for the rebound. */
function rebound(
  context: IAutoMovieMotionHumanActionContext<IRelease>,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: RELEASE, fixed: true, event: false },
      { name: "released", length: RECOVERY - RELEASE, fixed: true },
      { name: "regained", length: DURATION - RECOVERY, fixed: true },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const wrist: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context, { target: { type: "link", link: "rightHand" } },
  )(0);
  const move: readonly IAutoMovieMotionHumanPreparedPart[] = context.params.moving
    ? [
        AutoMovieMotionHumanReach.arm(
          AutoMovieMotionHumanAuthoring.over(context, [base]),
          {
            phases,
            side: "right",
            start: "released",
            recourse: [],
            stages: [
              {
                type: "goal",
                start: "regained",
                goal: {
                  effector: { type: "hand", side: "right", surface: "wrist" },
                  target: {
                    type: "world",
                    transform: {
                      ...wrist,
                      position: AutoMovieEngineVector3.add(wrist.position, {
                        x: 0,
                        y: 0.10,
                        z: 0.08,
                      }),
                    },
                  },
                  align: "frame",
                },
              },
            ],
          },
        ),
      ]
    : [];
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      ...move,
      AutoMovieMotionHumanCustody.launch(
        AutoMovieMotionHumanAuthoring.over(context, [base, ...move]),
        {
          phases,
          prop: "ball",
          sides: ["right"],
          time: "released",
          aim: context.params.regain
            ? { type: "rebound", time: "regained" }
            : { type: "velocity", velocity: { x: 0, y: -1, z: 0 } },
        },
      ),
    ],
    decisive: "released",
  });
}
