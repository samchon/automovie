import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A launch ends the hand's grip at the release and records the prop leaving
 * from where the hand shows it, on the parabola that reaches the aim.
 *
 * Scenarios, on an m-average performer holding a ball in the right hand, over
 * a reach with a 0.5 s approach, 0.2 s hold and 0.4 s release. The ball
 * leaves the hand at contact from the entry posture:
 *
 * 1. The part claims no channel; its right hand's grip window on the ball runs
 *    from the start to the release's share.
 * 2. Aimed at a world point 6 m ahead and 1 m up, reached in 0.8 s, the record
 *    leaves at the release second from the ball's displayed point, and its
 *    velocity carries the ball to the target in 0.8 s under gravity: point +
 *    v·t + ½·g·t² = target. With no tolerance it misses by at most the 1 µm
 *    touch default, and the part reports `contact.touch` and the
 *    `custody.release` scatter. With a 0.25 m catching radius it lands within
 *    the radius, off the target, and the same seed gives the same throw.
 * 3. Aimed by a stated velocity, the record carries that velocity unchanged.
 * 4. Aimed at 50 degrees to a point 4 m ahead and 1 m above the release point, the
 *    velocity leaves at 50 degrees and the parabola passes through the point;
 *    at 5 degrees a point 2 m ahead and 3 m up is unreachable and refused.
 * 5. A dribble back into the hand at `end` off a floor at y = 0 with restitution
 *    0.8: the part holds the ball again from the end's share, and the push
 *    falls to the floor, bounces with 0.8 of its landing speed and stands back
 *    at the release height at `end`, with no horizontal speed (the hand is
 *    where it released). The command binds the prop model once for the
 *    rebound. A ball with no restitution is refused.
 * 6. A flight time of 0 is refused on `aim.seconds`; a launch by the left hand,
 *    which holds nothing, is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the grip's end, both aims, the rebound and both refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Builds launch parts through the owner and reads each prepared launch record.
 * @evidence contracts/development/testing.md#independent-expectations The arrival point is computed from the record's point and velocity under standard gravity, 9.80665 m/s² down; the release point is the ball's displayed frame at the entry.
 */
export async function test_motions_authoring_custody_launch(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0.03, y: 0.02, z: 0.06 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      offset: 2,
      props: [ball()],
      holds: { right: "ball" },
      carried: { right: carried },
    },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.5, hold: 0.2, release: 0.4 },
  );
  const release: number = 0.5;
  const target: IAutoMovieVector3 = { x: 0, y: 1, z: 6 };

  const aimed: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.launch(context, {
      phases,
      prop: "ball",
      sides: ["right"],
      time: "contact",
      aim: {
        type: "target",
        target: {
          type: "world",
          transform: {
            position: target,
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
        duration: 0.8,
      },
    });
  const window = aimed.contacts[0]!;
  TestValidator.predicate(
    "the right hand's grip window, claiming no channel, ends at the release",
    aimed.tracks.length === 0 &&
      aimed.contacts.length === 1 &&
      window.part === "rightHand" &&
      window.kind === "grip" &&
      window.support.kind === "prop" &&
      window.support.subject === "ball" &&
      window.start === 0 &&
      nclose(window.end, release / (0.5 + 0.2 + 0.4), 1e-12),
  );
  const record: IAutoMovieMotionPropLaunch = launched(aimed);
  TestValidator.predicate(
    "release second",
    nclose(record.time, release, 1e-12),
  );
  TestValidator.predicate(
    "release point",
    vclose(
      record.point,
      context.prop("ball").frame(context.entry.time).position,
      1e-6,
    ),
  );
  const t: number = 0.8;
  const arrival: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      record.point,
      AutoMovieEngineVector3.scale(record.velocity, t),
    ),
    { x: 0, y: -0.5 * STANDARD_GRAVITY * t * t, z: 0 },
  );
  // Without a tolerance the arrival may scatter by the touch tolerance, 1 µm.
  TestValidator.predicate(
    "reaches the target",
    distance(arrival, target) <= 1e-6 + 1e-9 &&
      record.aim !== undefined &&
      "duration" in record.aim &&
      record.aim.duration === t &&
      vclose(record.aim.point, arrival, 1e-10),
  );
  TestValidator.predicate(
    "reports the touch default and the scatter",
    aimed.defaults.some((u) => u.key === "contact.touch") &&
      aimed.variations.some((u) => u.key === "custody.release"),
  );

  // With a 0.25 m catching radius the arrival lands within it, the same for
  // the same seed, and misses the target by some amount (a skill's scatter).
  const loose = (): IAutoMovieMotionPropLaunch =>
    launched(
      AutoMovieMotionHumanCustody.launch(context, {
        phases,
        prop: "ball",
        sides: ["right"],
        time: "contact",
        aim: {
          type: "target",
          target: world(target),
          duration: 0.8,
          tolerance: 0.25,
        },
      }),
    );
  const first: IAutoMovieMotionPropLaunch = loose();
  const landing: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      first.point,
      AutoMovieEngineVector3.scale(first.velocity, t),
    ),
    { x: 0, y: -0.5 * STANDARD_GRAVITY * t * t, z: 0 },
  );
  const miss: number = distance(landing, target);
  TestValidator.predicate("within the radius", miss <= 0.25 + 1e-9);
  TestValidator.predicate("scattered", miss > 1e-6);
  TestValidator.predicate(
    "same seed, same throw",
    vclose(loose().velocity, first.velocity, 0),
  );

  const velocity: IAutoMovieVector3 = { x: 0.5, y: 4, z: 7 };
  const stated: IAutoMovieMotionPropLaunch = launched(
    AutoMovieMotionHumanCustody.launch(context, {
      phases,
      prop: "ball",
      sides: ["right"],
      time: "contact",
      aim: { type: "velocity", velocity },
    }),
  );
  TestValidator.predicate("stated velocity", vclose(stated.velocity, velocity));

  // At 50 degrees to a point 4 m ahead and 1 m above the release point, the
  // parabola passes through it.
  const above: IAutoMovieVector3 = AutoMovieEngineVector3.add(record.point, {
    x: 0,
    y: 1,
    z: 4,
  });
  const angled: IAutoMovieMotionPropLaunch = launched(
    AutoMovieMotionHumanCustody.launch(context, {
      phases,
      prop: "ball",
      sides: ["right"],
      time: "contact",
      aim: { type: "angle", target: world(above), elevation: 50 },
    }),
  );
  const horizontal: number = Math.hypot(angled.velocity.x, angled.velocity.z);
  TestValidator.predicate(
    "release angle",
    nclose(
      Math.atan2(angled.velocity.y, horizontal) * (180 / Math.PI),
      50,
      1e-9,
    ),
  );
  const flight: number = 4 / horizontal;
  TestValidator.predicate(
    "passes through the target",
    nclose(
      record.point.y +
        angled.velocity.y * flight -
        0.5 * STANDARD_GRAVITY * flight * flight,
      above.y,
      1e-5,
    ) && nclose(angled.velocity.x, 0, 1e-5),
  );
  const tooFlat = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.launch(context, {
      phases,
      prop: "ball",
      sides: ["right"],
      time: "contact",
      aim: {
        type: "angle",
        target: world(
          AutoMovieEngineVector3.add(record.point, { x: 0, y: 3, z: 2 }),
        ),
        elevation: 5,
      },
    }),
  );
  TestValidator.predicate(
    "too flat to reach",
    tooFlat?.kind === "reach" && tooFlat.axis === "aim.elevation",
  );

  // A dribble from the entry hand back into it at `end`, off a floor at y = 0
  // that returns 0.8 of the vertical speed.
  const bouncing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      offset: 2,
      props: [ball(0.8)],
      holds: { right: "ball" },
      carried: { right: carried },
    },
  );
  let propBindings: number = 0;
  let entryReads: number = 0;
  const dribble: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.launch(
      {
        ...bouncing,
        prop(subject: string): IAutoMovieMotionHumanPropReader {
          ++propBindings;
          const reader: IAutoMovieMotionHumanPropReader = bouncing.prop(subject);
          return {
            ...reader,
            frame(time: number): IAutoMovieRigidTransform {
              ++entryReads;
              return reader.frame(time);
            },
          };
        },
      },
      {
        phases,
        prop: "ball",
        sides: ["right"],
        time: "contact",
        aim: {
          type: "rebound",
          time: "end",
          surface: world({ x: 0, y: 0, z: 0 }),
        },
      },
    );
  TestValidator.predicate(
    "the rebound binds the prop model at most once beyond the displayed frame reads",
    entryReads > 0 && propBindings <= entryReads + 1,
  );
  const hold = dribble.holds[0]!;
  TestValidator.predicate(
    "held again at the end",
    dribble.holds.length === 1 &&
      hold.side === "right" &&
      hold.prop === "ball" &&
      hold.start === 1,
  );
  const pushed: IAutoMovieMotionPropLaunch = launched(dribble);
  const T: number = 0.2 + 0.4;
  // The bounce second, the root of y0 + v t - g t^2 / 2 = 0 for the push.
  const g: number = STANDARD_GRAVITY;
  const y0: number = pushed.point.y;
  const v: number = pushed.velocity.y;
  const t1: number = (v + Math.sqrt(v * v + 2 * g * y0)) / g;
  const up: number = -0.8 * (v - g * t1);
  const rest: number = T - t1;
  TestValidator.predicate(
    "bounces back to the hand",
    t1 > 0 &&
      t1 < T &&
      nclose(up * rest - 0.5 * g * rest * rest, y0, 1e-9) &&
      vclose(
        { x: pushed.velocity.x, y: 0, z: pushed.velocity.z },
        { x: 0, y: 0, z: 0 },
        1e-12,
      ),
  );
  const noBounce = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.launch(context, {
      phases,
      prop: "ball",
      sides: ["right"],
      time: "contact",
      aim: { type: "rebound", time: "end" },
    }),
  );
  TestValidator.predicate(
    "no restitution",
    noBounce?.kind === "affordance" && noBounce.axis === "prop",
  );
  const noTime = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.launch(context, {
      phases,
      prop: "ball",
      sides: ["right"],
      time: "contact",
      aim: {
        type: "target",
        target: {
          type: "world",
          transform: {
            position: target,
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
        duration: 0,
      },
    }),
  );
  TestValidator.predicate(
    "no flight time",
    noTime?.kind === "parameter" && noTime.axis === "aim.seconds",
  );
  const noHold = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.launch(context, {
      phases,
      prop: "ball",
      sides: ["left"],
      time: "contact",
      aim: { type: "velocity", velocity },
    }),
  );
  TestValidator.predicate(
    "left holds nothing",
    noHold?.kind === "affordance" && noHold.axis === "prop",
  );
}

const STANDARD_GRAVITY: number = 9.80665;

/*
 * The part's single prepared launch.
 */
function launched(
  part: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionPropLaunch {
  TestValidator.equals("one launch", part.launches.length, 1);
  return part.launches[0]!;
}

/*
 * A ball at the origin.
 */
function ball(restitution?: number): IAutoMovieMotionHumanProp {
  return {
    subject: "ball",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [],
    ...(restitution === undefined
      ? {}
      : { body: { mass: 0.62, centerOfMass: null, restitution } }),
  };
}

/*
 * The distance between two points, metres.
 */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/*
 * A world frame target at a point.
 */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieEngineQuaternion.identity() },
  };
}
