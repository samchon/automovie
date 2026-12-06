import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightRotated,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Check the clocks and displayed root motion of prepared flight transitions.
 *
 * Scenarios:
 *
 * 1. A moving spring bed carries both feet between successive flights.
 * 2. The dropped root meets the braking and held states at the authored seconds.
 * 3. A pendulum releases on its tangent and transfers rope grips to foot plants.
 * 4. A backwards turn follows a ballistic centre and conserves angular momentum.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases name the spring, catch, swing and rotating flight transitions.
 * @evidence contracts/development/testing.md#behavioral-verification The cases prepare the public flight commands and sample their displayed root and contacts.
 * @evidence contracts/development/testing.md#independent-expectations Apex heights, braking rates, pendulum period and ballistic motion constrain the displayed transitions.
 */
export async function test_motions_authoring_flight_transitions(): Promise<void> {
  await checkBounce();
  await checkArrest();
  await checkSwing();
  await checkRotation();
}

/**
 * Pins bounce timing, spring travel and the moving contact frame.
 *
 * Scenarios:
 * 1. The first apex is the push and the next apex is capped.
 * 2. The moving bed takes the energy of the first landing. Both feet
 *    plant on its frame through compression and leave for the next flight.
 * 3. An unsustainable apex and a nonintegral bounce count are refused.
 */
async function checkBounce(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const level: number = standing.entry.feet.left.ankle.y -
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [
        {
          subject: "bed",
          frame: world({ x: 0, y: level, z: 0 }).transform,
          points: {},
        },
      ],
    },
  );
  const g: number = AutoMovieEngineGravity.STANDARD;
  const weight: number = body.massModel.mass * g;
  const push: number = 0.25;
  const depth: number = 0.1;
  const energy: number = weight * (push + depth);
  const props: IAutoMovieMotionHumanFlight.IBed = {
    bed: { type: "root", entity: "bed" },
    stiffness: {
      linear: (1.5 * energy) / depth ** 2,
      cubic: energy / depth ** 4,
    },
    push,
    keep: 0.5,
    apex: 0.3,
    count: 2,
  };
  const timing: IAutoMovieMotionHumanFlight.IBounced =
    AutoMovieMotionHumanFlight.bounced(context, props);
  const firstSpeed: number = Math.sqrt(2 * g * push);
  const secondSpeed: number = Math.sqrt(2 * g * props.apex);
  const deepest: number = timing.touchdowns[0]! + (Math.PI * depth) / (2 * firstSpeed);
  TestValidator.predicate(
    "heights and intervals agree with the projectile and spring energy",
    nclose(timing.heights[0]!, push, 1e-12) &&
      nclose(timing.heights[1]!, props.apex, 1e-12) &&
      nclose(timing.apexes[0]! - timing.takeoffs[0]!, firstSpeed / g, 1e-12) &&
      nclose(timing.takeoffs[1]!, deepest + (Math.PI * depth) / (2 * secondSpeed), 1e-5),
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "bout", length: timing.duration, fixed: true, event: false },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.bounce(
    context,
    { ...props, phases, start: "start", end: "end" },
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: part,
      parts: [],
    }),
  );
  const shown = (t: number): IAutoMovieMotionHumanPosture =>
    read(t, [], undefined, context.entry.posture);
  TestValidator.predicate(
    "the root rises to apex and descends with the sprung support",
    nclose(shown(timing.apexes[0]!).root.y - shown(0).root.y, push, 1e-5) &&
      nclose(shown(deepest).root.y - shown(0).root.y, -depth, 1e-5),
  );
  const drive = part.tracks.find((track) => track.type === "prop");
  if (drive?.type !== "prop") throw new Error("The prepared bed has no prop track");
  const { times, coefficients } = drive.position;
  const segment: number = times.findIndex(
    (time: number): boolean => time > deepest,
  ) - 1;
  const seconds: number = deepest - times[segment]!;
  const y: number = 12 * segment + 4;
  const bedAtDepth: number = coefficients[y]! + seconds *
    (coefficients[y + 1]! + seconds *
      (coefficients[y + 2]! + seconds * coefficients[y + 3]!));
  TestValidator.predicate(
    "the displayed bed has the same deflection as the heel trajectory",
    nclose(bedAtDepth, level - depth, 1e-5),
  );
  const planted = part.contacts.filter((contact): boolean =>
    contact.start <= deepest / phases.end && deepest / phases.end <= contact.end,
  );
  TestValidator.equals("both plants name the driven bed", planted.map((contact) =>
    [contact.part, contact.kind, contact.support]),
  [
    ["leftFoot", "plant", { kind: "prop", subject: "bed" }],
    ["rightFoot", "plant", { kind: "prop", subject: "bed" }],
  ]);
  TestValidator.equals(
    "each flight publishes three ordered events",
    part.events.map((event): string => event.name),
    ["takeoff0", "apex0", "touchdown0", "takeoff1", "apex1", "touchdown1"],
  );
  const shortened = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.bounced(context, { ...props, apex: 0.501 }),
  );
  const fractional = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.bounced(context, { ...props, count: 1.5 }),
  );
  TestValidator.equals(
    "the measured refusals identify the parameter",
    [shortened?.axis, fractional?.axis],
    ["apex", "count"],
  );
}

/**
 * Pins the caught and stopped root states on a delayed clock.
 *
 * Scenarios:
 * 1. Analytic drop, uniform braking and hold meet their positions and rates.
 * 2. A braking bound below the needed acceleration is refused.
 */
async function checkArrest(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext =
    motionActionContext(body, {}, { at: { x: 1, y: 3, z: 2 } });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: 0.25, fixed: true, event: false },
      { name: "descent", length: 3, fixed: true, event: false },
    ],
  });
  const drop: number = 0.5;
  const stop: number = 1;
  const hold: number = 0.2;
  const props: IAutoMovieMotionHumanFlight.IArrest<"start" | "wait" | "descent" | "end"> =
    { phases, start: "descent", end: "end", drop, stop, hold };
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.arrest(
    context,
    props,
  );
  const g: number = AutoMovieEngineGravity.STANDARD;
  const speed: number = Math.sqrt(2 * g * drop);
  const top: number = context.entry.pose.root!.translation.y;
  const braking: number = (speed ** 2) / (2 * (top - drop - stop));
  const caught: number = phases.time("descent") + speed / g;
  const stopped: number = caught + speed / braking;
  TestValidator.equals(
    "arrest publishes its stages in order",
    part.events.map((event) => event.name),
    ["caught", "stopped", "land"],
  );
  TestValidator.predicate("event times follow the measured speed and braking",
    nclose(part.events[0]!.time, caught, 1e-12) &&
      nclose(part.events[1]!.time, stopped, 1e-12),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: part,
      parts: [],
    }),
  );
  const y = (t: number): number => read(
    t,
    [],
    undefined,
    context.entry.posture,
  ).root.y;
  const d: number = 1e-4;
  TestValidator.predicate("the catch preserves speed, then the stopped root holds",
    nclose(y(caught), top - drop, 1e-10) &&
      nclose((y(caught - d) - y(caught + d)) / (2 * d), speed, 0.001) &&
      nclose(y(caught + d) - 2 * y(caught + 2 * d) + y(caught + 3 * d), braking * d ** 2, 1e-12) &&
      nclose(y(stopped + hold / 2), stop, 1e-10) &&
      nclose(y(phases.end - d), 0, 1e-8),
  );
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.arrest(context, {
      ...props,
      deceleration: braking / 2,
    }),
  );
  TestValidator.equals(
    "braking is admitted against the bound",
    [refusal?.kind, refusal?.axis],
    ["parameter", "deceleration"],
  );
}

/**
 * Pins the simple pendulum's period and tangent release.
 *
 * Scenarios:
 * 1. A target reached by a release at the swing's bottom verifies the
 *    quarter-period and flight interval.
 * 2. An independently driven rope carries both displayed grip sites as
 *    the performer swings, then the grip windows pass to the foot plants.
 * 3. A target outside the swing plane is refused.
 */
async function checkSwing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const hips: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: "hips" },
  })(0).position;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const radius: number = Math.hypot(0.8, 2);
  const omega: number = Math.sqrt(g / radius);
  const theta: number = Math.atan(0.8 / 2);
  const anchor: IAutoMovieVector3 = {
    x: hips.x + 0.8,
    y: hips.y + 2,
    z: hips.z,
  };
  const time: number = Math.PI / (2 * omega);
  const flight: number = Math.sqrt(0.5 / g);
  const restHip: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  // The quiet stance is 5 mm down from extension, with its measured lean
  // turned in +X toward the landing.
  const landHipOffset: IAutoMovieVector3 = {
    x: restHip.z + body.upright.lean,
    y: restHip.y - 0.005,
    z: -restHip.x,
  };
  const landing: IAutoMovieVector3 = {
    x: anchor.x + radius * theta * omega * flight - landHipOffset.x,
    y: anchor.y - radius - 0.25 - landHipOffset.y,
    z: hips.z - landHipOffset.z,
  };
  const timed: IAutoMovieMotionHumanFlight.ISwung = AutoMovieMotionHumanFlight.swung(
    context,
    {
      anchor: world(anchor),
      landing: world(landing),
    },
  );
  TestValidator.predicate("the tangent reaches the lower plane from period divided by four",
    nclose(timed.release, time, 5e-4) &&
      nclose(timed.touchdown - timed.release, flight, 5e-4) &&
      nclose(timed.duration - timed.touchdown, 0.35, 1e-12),
  );
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    context.entry.pose,
  );
  const left: IAutoMovieVector3 = palm(bones, "palmLeft");
  const right: IAutoMovieVector3 = palm(bones, "palmRight");
  const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    right,
    left,
  );
  const rope: IAutoMovieMotionHumanProp = {
    subject: "rope",
    points: {},
    frame: world(anchor).transform,
    affordances: [
      {
        kind: "bar",
        id: "grip",
        extent: null,
        length: AutoMovieEngineVector3.length(between),
        frame: {
          translation: AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.prepareLerp(left, right)(0.5),
            anchor,
          ),
          rotation: AutoMovieEngineMath.rotationBetween(
            { x: 1, y: 0, z: 0 },
            between,
          ),
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  };
  const posed: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [rope] },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(posed, {
    phases: [
      { name: "held", length: timed.release, fixed: true, event: false },
      {
        name: "release",
        length: timed.duration - timed.release,
        fixed: true,
        event: false,
      },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.swing(
    posed,
    {
      phases,
      start: "start",
      release: "release",
      end: "end",
      anchor: world(anchor),
      landing: world(landing),
      rope: { type: "site", entity: "rope", site: "grip" },
    },
  );
  TestValidator.equals(
    "the performer grips the prop, then plants on the landing",
    part.contacts.map((contact) => [contact.part, contact.kind]),
    [
      ["leftHand", "grip"],
      ["rightHand", "grip"],
      ["leftFoot", "plant"],
      ["rightFoot", "plant"],
    ],
  );
  TestValidator.predicate("the grip and the prop track end at the measured release",
    part.tracks.some((track): boolean => track.type === "prop" && track.prop === "rope" &&
      nclose(track.end, timed.release, 1e-12)) &&
    nclose(part.contacts[0]!.end * phases.end, timed.release, 1e-12) &&
    nclose(part.contacts[2]!.start * phases.end, timed.touchdown, 1e-12),
  );
  const show = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(posed, {
      phases,
      base: part,
      parts: [],
    }),
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const timeInSwing: number = timed.release / 2;
  const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(show(timeInSwing, [], undefined, posed.entry.posture)),
  );
  const angle: number = theta * (1 - Math.cos(omega * timeInSwing));
  const pivoted = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
    AutoMovieEngineMath.degrees(angle),
  );
  for (const [name, first] of [
    ["palmLeft", left],
    ["palmRight", right],
  ] as const) {
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      anchor,
      AutoMovieEngineQuaternion.rotateVector(
        pivoted,
        AutoMovieEngineVector3.subtract(first, anchor),
      ),
    );
    TestValidator.predicate(
      "each hand retains its point on the swinging rope",
      AutoMovieEngineVector3.distance(palm(shown, name), expected) <= 0.001,
    );
  }
  const settled: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(show(timed.duration - 0.01, [], undefined, posed.entry.posture)),
  );
  const compressed: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(show(timed.touchdown + 0.175, [], undefined, posed.entry.posture)),
  );
  TestValidator.predicate(
    "the landing absorbs the descent while both feet keep their planted place",
    compressed[AutoMovieEngineBoneIndex.hips]!.worldPosition.y <
      settled[AutoMovieEngineBoneIndex.hips]!.worldPosition.y - 0.01 &&
    (["leftFoot", "rightFoot"] as const).every((part): boolean => {
      const index: number = AutoMovieEngineBoneIndex[part];
      return AutoMovieEngineVector3.distance(
        compressed[index]!.worldPosition,
        settled[index]!.worldPosition,
      ) <= 0.005;
    }),
  );
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.swung(context, {
      anchor: world(anchor),
      landing: world({ ...landing, z: landing.z + 1 }),
    }),
  );
  TestValidator.equals(
    "a cross-plane landing is refused",
    [refused?.kind, refused?.axis],
    ["reach", "landing"],
  );

  function palm(
    resolved: IAutoMovieResolvedBones,
    name: "palmLeft" | "palmRight",
  ): IAutoMovieVector3 {
    const frame = body.surfaces.regions[name];
    return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
      resolved[AutoMovieEngineBoneIndex[frame.bone]]!,
    );
  }
}

/**
 * Pins the backwards turning flight and its ballistic centre.
 *
 * Scenarios:
 * 1. A backwards tuck builds on the measured clock and opens in flight.
 * 2. Early, middle and late samples keep the centre on its drag-free
 *    parabola and conserve the displayed angular momentum.
 * 3. Shortening the authored flight clock is refused before shooting.
 */
async function checkRotation(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const velocity: IAutoMovieVector3 = { x: 0, y: 4, z: 0.4 };
  const props: IAutoMovieMotionHumanFlight.IMeasureRotate = {
    shape: "tuck",
    somersaults: -1,
    velocity,
  };
  const measured: IAutoMovieMotionHumanFlightRotated = AutoMovieMotionHumanRefusal.unwrap(
    AutoMovieMotionHumanFlight.measureRotate(context, props),
  );
  const g: number = AutoMovieEngineGravity.STANDARD;
  TestValidator.predicate("level flight has the analytical duration and apex",
    nclose(measured.duration, (2 * velocity.y) / g, 1e-12) &&
      nclose(measured.apex, velocity.y ** 2 / (2 * g), 1e-12) &&
      measured.momentum > 0,
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "air", length: measured.duration, fixed: true, event: false },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.rotate(
    context,
    { ...props, phases, start: "start", end: "end" },
  );
  TestValidator.equals(
    "flight publishes shape instants and has no contact",
    [
      part.events.map((event) => event.name),
      part.contacts.length,
      part.ends?.kind,
    ],
    [["closed", "apex", "opened"], 0, "airborne"],
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: part,
      parts: [],
    }),
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const centre = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    body.massModel,
  );
  const bones = (t: number): IAutoMovieResolvedBones =>
    body.poseResolution.resolveMap(
      display(read(t, [], undefined, context.entry.posture)),
    );
  const at = (t: number): IAutoMovieVector3 => centre(bones(t));
  const start: IAutoMovieVector3 = at(0);
  for (const share of [0.73, 0.09, 0.43, 0.91]) {
    const time: number = share * phases.end;
    const position: IAutoMovieVector3 = at(time);
    TestValidator.predicate("the changing root offset follows the ballistic centre",
      nclose(position.x, start.x, 0.002) &&
        nclose(position.y, start.y + velocity.y * time - (g / 2) * time ** 2, 0.002) &&
        nclose(position.z, start.z + velocity.z * time, 0.002),
    );
  }
  const poseMass = AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(
    body.massModel,
  );
  const momentumBetween = AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumBetween(
    body.massModel,
  );
  const angular = (time: number): IAutoMovieVector3 => {
    const half: number = 0.0001;
    return momentumBetween(
      poseMass(bones(time - half)),
      poseMass(bones(time + half)),
      2 * half,
    ).angular;
  };
  const first: IAutoMovieVector3 = angular(0.28 * phases.end);
  const last: IAutoMovieVector3 = angular(0.7 * phases.end);
  TestValidator.predicate("the world angular momentum stays fixed through the tuck",
    nclose(AutoMovieEngineVector3.length(first), measured.momentum, 0.03 * measured.momentum) &&
      AutoMovieEngineVector3.distance(first, last) <= 0.03 * measured.momentum,
  );
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanFlight.rotate(context, {
      ...props,
      phases,
      start: "air",
      end: "air",
    }),
  );
  TestValidator.equals(
    "rotation requires the measured arrival second",
    refusal?.axis,
    "end",
  );
}

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieEngineQuaternion.identity() },
  };
}
