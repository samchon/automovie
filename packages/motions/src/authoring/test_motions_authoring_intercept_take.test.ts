import {
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanWork,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanIntercept,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Take a tennis ball in a rotated frame from the original spherical launch.
 *
 * A fixed closure at film second 2.8 joins flight to the right hand. The
 * contact is one radius along the receiving palm, with the ball's model-local
 * centre away from its origin. The world rotation and position both have to
 * agree at closure, even if a different origin and rotation put the same
 * sphere centre there. A millisecond timing error, an occupied hand, and a
 * flight whose grip frame changed give separate typed refusals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the clock, the launch and displayed pose witness, and the adjacent refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls solve and take through the public SDK, joins the part via Authoring and checks the displayed hand using the public evaluator and HandFrame.
 * @evidence contracts/development/testing.md#independent-expectations Uses a ballistic parabola and its analytic derivative, a sphere's radius against the palm and the closed-form turning time of an underdamped oscillator. Exact launch identity and a shifted origin with the same centre distinguish capture from centre-only placement.
 */
export async function test_motions_authoring_intercept_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const initial: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { offset: OFFSET },
  );
  const hand: IAutoMovieMotionHumanHand.IFrame =
    AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      "right",
      "grip",
      "flat",
    )(initial.entry.pose);
  const readPalm = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "palm",
    "flat",
  );
  const palm: IAutoMovieMotionHumanHand.IFrame = readPalm(initial.entry.pose);
  const ball = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "tennis",
  });
  const shapes = ball.shapes();
  const shape = shapes[0];
  assert.ok(shape?.kind === "sphere");
  const site = ball.affordances.find(({ id }) => id === "grip");
  assert.ok(site);
  const local: IAutoMovieVector3 = shape.transform.position;
  const expected: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.add(palm.point, { x: 0, y: 0.12, z: 0.06 }),
    hand.normal,
    shape.radius,
  );
  const facing: IAutoMovieQuaternion = AutoMovieArchetypeFrame.facing(
    expected,
    AutoMovieEngineVector3.scale(hand.normal, -1),
    hand.forward,
  ).rotation;
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      facing,
      AutoMovieEngineQuaternion.inverse(site.frame.rotation),
    ),
  );
  const centreOffset: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(rotation, local);
  const closure: IAutoMovieRigidTransform = frame(OFFSET + CONTACT);
  function frame(t: number): IAutoMovieRigidTransform {
    const delta: number = t - (OFFSET + CONTACT);
    return {
      position: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(expected, {
          x: 0,
          y: -0.5 * AutoMovieEngineGravity.STANDARD * delta ** 2,
          z: -SPEED * delta,
        }),
        centreOffset,
      ),
      rotation,
    };
  }

  const launch: IAutoMovieMotionPropLaunch = {
    prop: "ball",
    time: RELEASE,
    point: frame(OFFSET + RELEASE).position,
    velocity: {
      x: 0,
      y: AutoMovieEngineGravity.STANDARD * (CONTACT - RELEASE),
      z: -SPEED,
    },
    rotation,
    sphere: { radius: shape.radius, centre: local },
  };
  function launchAt(t: number): IAutoMovieMotionPropLaunch | undefined {
    return t >= OFFSET + RELEASE ? launch : undefined;
  }
  const reader: IAutoMovieMotionHumanPropReader = {
    prop: {
      subject: "ball",
      frame: frame(OFFSET + RELEASE),
      points: {},
      shapes,
      affordances: ball.affordances,
      body: ball.body,
    },
    frame,
    launchAt,
    flightApproach(
      t: number,
      before: number,
    ): IAutoMovieMotionHumanPropReader.IFlightApproach | undefined {
      return launchAt(before) === undefined
        ? undefined
        : { launch, frame: frame(t), before: frame(before), sample: frame };
    },
  };
  const actions: IAutoMovieMotionHumanPlacedAction = {
    subject: "thrower",
    name: "throwObject",
    family: "throwObject",
    params: {},
    motion: { ...preparedMotion.of([]), launches: [launch] },
    offset: OFFSET,
    entryTime: OFFSET,
    end: OFFSET + 1,
  };
  const work: IAutoMovieMotionHumanWork[] = [];
  const context: IAutoMovieMotionHumanActionContext = {
    ...initial,
    action: (): IAutoMovieMotionHumanPlacedAction => actions,
    prop: (): IAutoMovieMotionHumanPropReader => reader,
    work: (entry: IAutoMovieMotionHumanWork): void => {
      work.push(entry);
    },
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: CONTACT, fixed: true },
      { name: "intercept", length: TAIL, fixed: true },
    ],
  });
  const meeting: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(context, {
      prop: "ball",
      anchor: "pass",
      sides: ["right"],
      start: RELEASE,
      end: CONTACT + 0.01,
      time: CONTACT,
    });
  const props: IAutoMovieMotionHumanIntercept.ITake<Instant> = {
    phases,
    prop: "ball",
    start: "approach",
    time: "intercept",
    meeting,
  };
  assert.ok(vclose(meeting.point, expected, 1e-12));
  assert.ok(vclose(meeting.velocity, { x: 0, y: 0, z: -SPEED }, 1e-10));
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanIntercept.take(context, props);
  assert.equal(part.holds.length, 1);
  const hold = part.holds[0]!;
  assert.equal(hold.prop, "ball");
  assert.equal(hold.side, "right");
  assert.ok(nclose(hold.start, CONTACT / (CONTACT + TAIL), 1e-12));
  assert.ok(hold.fingers !== undefined && Object.keys(hold.fingers).length > 0);
  const caught = hold.caught;
  assert.ok(caught);
  assert.equal(caught.launch, launch);
  assert.equal(caught.handContactStart, OFFSET);
  assert.ok(caught.matches(closure));
  const twist: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
  const quarterTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    rotation,
    twist,
  );
  const reseated: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      expected,
      AutoMovieEngineQuaternion.rotateVector(quarterTurn, local),
    ),
    rotation: quarterTurn,
  };
  assert.ok(
    !caught.matches(reseated),
    "the same centre can hide a different prop frame",
  );
  assert.deepEqual(
    part.events.filter(({ name }) => name === "caught"),
    [{ name: "caught", time: CONTACT }],
  );
  const omega: number =
    2 * Math.PI *
    AutoMovieMotionHumanDefaults.number(context, { key: "give.frequency" }).value;
  const damping: number =
    AutoMovieMotionHumanDefaults.number(context, { key: "give.damping" }).value;
  const damped: number = omega * Math.sqrt(1 - damping * damping);
  const peak: number = CONTACT + Math.atan2(damped, damping * omega) / damped;
  const secured = part.events.find(({ name }) => name === "secured");
  assert.ok(secured !== undefined && nclose(secured.time, peak, 1e-12));

  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    });
  assert.ok(work.some(({ kind }) => kind === "fit"));
  const completed: number = work.length;
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function palmAt(t: number): IAutoMovieMotionHumanHand.IFrame {
    return readPalm(display(read(t, [], undefined, context.entry.posture)));
  }
  const closed: IAutoMovieMotionHumanHand.IFrame = palmAt(CONTACT);
  const gap: number =
    AutoMovieEngineVector3.distance(closed.point, expected) - shape.radius;
  assert.ok(
    gap >= -0.002 && gap <= AutoMovieEngineFilmTolerance.SITE,
    `palm gap ${gap} m`,
  );
  assert.ok(palmAt(peak).point.z < closed.point.z);
  assert.deepEqual(palmAt(CONTACT), closed);
  assert.equal(work.length, completed);

  assert.throws(
    () =>
      AutoMovieMotionHumanIntercept.take(context, {
        ...props,
        meeting: { ...meeting, time: CONTACT + 0.001 },
      }),
    refusal("parameter", "at"),
  );
  assert.throws(
    () =>
      AutoMovieMotionHumanIntercept.take(
        {
          ...context,
          entry: { ...context.entry, holds: { right: "another-ball" } },
        },
        props,
      ),
    refusal("channel", "sides[0]"),
  );
  assert.throws(
    () =>
      AutoMovieMotionHumanIntercept.take(context, {
        ...props,
        sides: ["left", "right"],
      }),
    refusal("affordance", "prop"),
  );
  assert.throws(
    () =>
      AutoMovieMotionHumanIntercept.take(
        { ...context, prop: () => ({ ...reader, frame: () => reseated }) },
        props,
      ),
    refusal("reach", "prop"),
  );
}

type Instant = "approach" | "intercept" | "start" | "end";
const OFFSET: number = 2;
const RELEASE: number = 0.45;
const CONTACT: number = 0.8;
const TAIL: number = 0.6;

const SPEED: number = 0.3;

/** Match a refusal by its public fields. */
function refusal(
  kind: IAutoMovieMotionHumanRefusal.Kind,
  axis: string,
): (thrown: unknown) => boolean {
  return (thrown: unknown): boolean =>
    thrown instanceof AutoMovieMotionHumanRefusal &&
    thrown.kind === kind &&
    thrown.axis === axis;
}
