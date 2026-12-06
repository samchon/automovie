import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { ZERO } from "../internal/reference-frames/ZERO";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";

/**
 * Exercise fixed-world sharing with each supported holder arrangement.
 *
 * Scenarios:
 *
 * 1. Two hands share a moving rigid bar through its last owned instant.
 * 2. Two performers exchange custody at the giver's release.
 * 3. An existing grip stays seated on an upright shared path.
 */
export async function test_motions_authoring_custody_share(): Promise<void> {
  await checkTwoHands();
  await checkTwoPeople();
  await checkUprightEntry();
  await checkMovingRoot();
}

/** Sample a shared load on the independently placed base between its keys. */
async function checkMovingRoot(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const half: number = body.measure.shoulderHalfWidth;
  const prop: IAutoMovieMotionHumanProp = bar(body, half, -half);
  const rate: number = 0.09;
  const chain: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("carrier")
    .play({
      name: "root-relative-load",
      params: {},
      template: (context): IAutoMovieMotionHumanPrepared => {
        const authored: IAutoMovieMotionHumanCustody.IShare = spec(context, prop, [
          { side: "left", site: "left", start: "start" },
          { side: "right", site: "right", start: "start" },
        ]);
        const root: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
          context, { target: { type: "root" } },
        )(0);
        const convert: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
          AutoMovieEngineRigidTransform.prepareRelative(root);
        const end: number = authored.phases.end;
        const base: IAutoMovieMotionHumanPreparedPart = preparedMotion.of([{
          type: "root",
          start: 0,
          end,
          position: {
            times: [0, end],
            width: 3,
            degree: 1,
            coefficients: [root.position.x, rate, root.position.y, 0, root.position.z, 0],
          },
          rotation: {
            times: [0, end],
            width: 3,
            degree: 0,
            coefficients: [0, 0, 0],
            origins: [root.rotation.x, root.rotation.y, root.rotation.z, root.rotation.w],
          },
        }]);
        const world = AutoMovieEngineRigidTransform.prepareCompose(prop.frame);
        const sharing: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.share(
          AutoMovieMotionHumanAuthoring.over(context, [base]),
          {
            ...authored,
            frame: { type: "root" },
            path: authored.path.map(({ time, pose }) => ({ time, pose: convert(world(pose)) })),
          },
        );
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases: authored.phases,
          base,
          parts: [sharing],
        });
      },
    });
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "root-relative-load",
      performers: [
        {
          subject: "carrier",
          body,
          at: ZERO,
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [prop],
      composition: chain.node,
    },
  );
  const shown = take.prop(prop.subject);
  for (const t of [0.14, 0.83, 0.36, 1.13, 0.14]) {
    const local: IAutoMovieRigidTransform = expectedCourse(prop, t / 1.4);
    assertFrame(shown(t), {
      ...local,
      position: AutoMovieEngineVector3.add(local.position, {
        x: rate * t,
        y: 0,
        z: 0,
      }),
    });
  }
}

/**
 * Both hands meet the sites of a rigid bar following a stop-to-stop course.
 *
 * Scenarios:
 *
 * 1. Read the sole prop track at both keys and at uneven interior seconds.
 *    Its origin and attitude take the independently computed quintic share.
 * 2. The public evaluator displays both grasp points on their moving sites,
 *    including the non-polynomial arcs caused by the changing orientation.
 * 3. Replay the same second after other samples and compare both wrists.
 * 4. Reject adjacent errors in the path, windows, site, entry hold or reach.
 */
async function checkTwoHands(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const half: number = body.measure.shoulderHalfWidth;
  const prop: IAutoMovieMotionHumanProp = bar(body, half, -half);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [prop] },
  );
  const props: IAutoMovieMotionHumanCustody.IShare = spec(context, prop, [
    { side: "left", site: "left", start: "start" },
    { side: "right", site: "right", start: "start", end: "end" },
  ]);
  const { part, motion }: ISharePlan = plan(context, props);
  const course: IAutoMovieMotionHumanPreparedProp = onlyCourse(motion);
  const show: ReadGrip = prepareGrips(context, prop, motion);
  const before: IAutoMovieVector3 = show(
    "right",
    0.49,
    readCourse(course, 0.49),
  );
  const end: number = props.phases.end;
  assertFrame(readCourse(course, end), expectedCourse(prop, 1));
  for (const t of [end - 1e-9, 0.13, 0, 1.07, 0.49]) {
    const actual: IAutoMovieRigidTransform = readCourse(course, t);
    const expected: IAutoMovieRigidTransform = expectedCourse(
      prop,
      t / props.phases.end,
    );
    assertFrame(actual, expected);
    for (const side of ["left", "right"] as const)
      assertPoint(
        `${side} hand on the turning bar at ${t} s`,
        show(side, t, actual),
        expectedSite(prop, side, expected),
        AutoMovieEngineFilmTolerance.SITE,
      );
  }
  assertPoint(
    "out-of-order reads replay the right grip",
    show("right", 0.49, readCourse(course, 0.49)),
    before,
    1e-10,
  );
  TestValidator.predicate(
    "only the left grip continues",
    part.holds.length === 1 && part.holds[0]!.side === "left",
  );
  TestValidator.predicate(
    "both grips claim their slots",
    part.claims.length === 2,
  );
  refuseAdjacent(context, props);
}

/**
 * A two-person transfer keeps one course and continuous rigid site spacing.
 *
 * Scenarios:
 *
 * 1. The giver holds from the start, the receiver joins at contact, and the
 *    giver releases while the receiver keeps holding.
 * 2. Both motions read the same prop throughout the overlap. The rigid
 *    separation between the two material grip points survives the turn.
 * 3. The writer is unique, and a gap or new claim on a busy hand is refused.
 */
async function checkTwoPeople(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const half: number = body.measure.shoulderHalfWidth;
  const separation: number = 0.68;
  const prop: IAutoMovieMotionHumanProp = bar(body, half, separation - half);
  const a: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      subject: "giver",
      props: [prop],
    },
  );
  const b: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      subject: "receiver",
      at: { x: separation, y: 0, z: 0 },
      props: [prop],
    },
  );
  const holders: readonly IAutoMovieMotionHumanCustody.IHolder[] = [
    {
      subject: a.subject,
      side: "left",
      site: "left",
      start: "start",
      end: "release",
    },
    { subject: b.subject, side: "right", site: "right", start: "contact" },
  ];
  const first: IAutoMovieMotionHumanCustody.IShare = spec(a, prop, holders);
  const giver: ISharePlan = plan(a, first);
  const receiver: ISharePlan = plan(b, spec(b, prop, holders));
  const course: IAutoMovieMotionHumanPreparedProp = onlyCourse(giver.motion);
  TestValidator.predicate(
    "the receiving act has no duplicate prop writer",
    receiver.motion.tracks.every((track): boolean => track.type !== "prop"),
  );
  TestValidator.predicate(
    "only the receiving hand leaves a hold",
    giver.part.holds.length === 0 && receiver.part.holds[0]?.side === "right",
  );
  const joins: number = first.phases.time("contact");
  const leaves: number = first.phases.time("release");
  const showLeft: ReadGrip = prepareGrips(a, prop, giver.motion);
  const showRight: ReadGrip = prepareGrips(b, prop, receiver.motion);
  const distance: number = separation - 2 * half;
  for (const t of [
    1.34,
    0.47,
    joins,
    0.11,
    leaves - 1e-9,
    leaves + 1e-9,
    0.47,
  ]) {
    const frame: IAutoMovieRigidTransform = readCourse(course, t);
    const expected: IAutoMovieRigidTransform = expectedCourse(
      prop,
      t / first.phases.end,
    );
    assertFrame(frame, expected);
    const left: IAutoMovieVector3 | undefined = t < leaves
      ? showLeft("left", t, frame)
      : undefined;
    const right: IAutoMovieVector3 | undefined = t >= joins
      ? showRight("right", t, frame)
      : undefined;
    if (left !== undefined)
      assertPoint(`giver at ${t} s`, left, expectedSite(prop, "left", expected), AutoMovieEngineFilmTolerance.SITE);
    if (right !== undefined)
      assertPoint(`receiver at ${t} s`, right, expectedSite(prop, "right", expected), AutoMovieEngineFilmTolerance.SITE);
    if (left !== undefined && right !== undefined)
      TestValidator.predicate("the displayed grips keep the bar's rigid span",
        Math.abs(gap(left, right) - distance) <= 2 * AutoMovieEngineFilmTolerance.SITE);
  }
  const after: number = leaves + 1e-9;
  const stillGuided: IAutoMovieRigidTransform = expectedCourse(
    prop,
    after / first.phases.end,
  );
  const released: number = gap(
    showLeft("left", after, stillGuided),
    expectedSite(prop, "left", stillGuided),
  );
  TestValidator.predicate(
    `the giver's released hand leaves its target (gap ${released} m, limit ${AutoMovieEngineFilmTolerance.SITE} m)`,
    released > AutoMovieEngineFilmTolerance.SITE,
  );
  nearRefusal(
    a,
    {
      ...first,
      holders: [
        { ...holders[0]!, end: "contact" },
        { ...holders[1]!, start: "release" },
      ],
    },
    "parameter",
    "holders",
  );
  nearRefusal(
    a,
    {
      ...first,
      holders: [{ side: "left", site: "left", start: "start" }, holders[1]!],
    },
    "parameter",
    "holders[0].subject",
  );
  nearRefusal(
    { ...b, entry: { ...b.entry, holds: { right: "another prop" } } },
    spec(b, prop, holders),
    "affordance",
    "holders[1].site",
  );
}

/**
 * Continue an entry grip on a load whose course removes an authored tilt.
 *
 * Scenarios:
 *
 * 1. Start from the displayed grip of the preceding plan. Offsetting all
 *    key rotations by a world tilt and requesting upright preserves the
 *    original yaw course and the entry grip.
 * 2. Moving the entry key sideways beyond the contact bound is refused.
 */
async function checkUprightEntry(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const half: number = body.measure.shoulderHalfWidth;
  const prop: IAutoMovieMotionHumanProp = bar(body, half, -half);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop],
    },
  );
  const original: IAutoMovieMotionHumanCustody.IShare = spec(context, prop, [
    { side: "right", site: "right", start: "start" },
  ]);
  const motion: IAutoMovieMotionHumanPrepared = plan(context, original).motion;
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const posture: IAutoMovieMotionHumanPosture = read(
    0,
    motion.inputs.map((): IAutoMovieMotionFrameSample => sample(prop.frame)),
    undefined,
    context.entry.posture,
  );
  const entered: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture,
      props: [prop],
      holds: { right: prop.subject },
    },
  );
  const tilt: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(23);
  const props: IAutoMovieMotionHumanCustody.IShare = {
    ...original,
    holders: [{ side: "right", site: "right" }],
    orientation: "upright",
    path: original.path.map(
      (key: IAutoMovieMotionHumanCustody.IKey): IAutoMovieMotionHumanCustody.IKey => ({
        ...key,
        pose: {
          ...key.pose,
          rotation: AutoMovieEngineQuaternion.multiply(tilt, key.pose.rotation),
        },
      }),
    ),
  };
  const next: ISharePlan = plan(entered, props);
  TestValidator.predicate(
    "the entry grip continues on the right",
    next.part.holds[0]?.side === "right" && next.part.holds[0].start === 0,
  );
  const course: IAutoMovieMotionHumanPreparedProp = onlyCourse(next.motion);
  const show: ReadGrip = prepareGrips(entered, prop, next.motion);
  assertFrame(readCourse(course, props.phases.end), expectedCourse(prop, 1));
  for (const t of [props.phases.end - 1e-9, 0.31 * props.phases.end, 0]) {
    const share: number = t / props.phases.end;
    const actual: IAutoMovieRigidTransform = readCourse(course, t);
    const expected: IAutoMovieRigidTransform = expectedCourse(prop, share);
    assertFrame(actual, expected);
    assertPoint(
      "entry hand stays attached as the load turns",
      show("right", t, actual),
      expectedSite(prop, "right", expected),
      AutoMovieEngineFilmTolerance.SITE,
    );
  }
  nearRefusal(
    entered,
    {
      ...props,
      path: [
        {
          time: "start",
          pose: { ...props.path[0]!.pose, position: { x: 0.02, y: 0, z: 0 } },
        },
        props.path[1]!,
      ],
    },
    "parameter",
    "path[0].pose",
  );
}

interface ISharePlan {
  part: IAutoMovieMotionHumanPreparedPart;
  motion: IAutoMovieMotionHumanPrepared;
}

function plan(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare,
): ISharePlan {
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases: props.phases });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.share(
    AutoMovieMotionHumanAuthoring.over(context, [base]),
    props,
  );
  return {
    part,
    motion: AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: props.phases,
      base,
      parts: [part],
    }),
  };
}

function spec(
  context: IAutoMovieMotionHumanActionContext,
  prop: IAutoMovieMotionHumanProp,
  holders: readonly IAutoMovieMotionHumanCustody.IHolder[],
): IAutoMovieMotionHumanCustody.IShare {
  return {
    phases: AutoMovieMotionHumanPhases.of(context, { approach: 0.2, hold: 1, release: 0.2 }),
    prop: prop.subject,
    // A translated frame takes the authored endpoints into the world once.
    frame: { type: "world", transform: {
      position: { x: 0, y: prop.frame.position.y, z: 0.36 },
      rotation: IDENTITY,
    } },
    path: [
      { time: "start", pose: { position: ZERO, rotation: IDENTITY } },
      { time: "end", pose: {
        position: { x: 0.02, y: 0.015, z: 0.035 },
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(TURN),
      } },
    ],
    holders,
    recourse: [],
  };
}

function refuseAdjacent(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare,
): void {
  const [first, second]: readonly IAutoMovieMotionHumanCustody.IHolder[] = props.holders;
  nearRefusal(context, { ...props, path: [] }, "parameter", "path");
  nearRefusal(
    context,
    { ...props, path: [...props.path].reverse() },
    "parameter",
    "path[1].time",
  );
  nearRefusal(
    context,
    { ...props, holders: [{ ...first!, end: "start" }, second!] },
    "parameter",
    "holders[0].end",
  );
  nearRefusal(
    context,
    { ...props, holders: [first!, { ...second!, side: first!.side }] },
    "parameter",
    "holders[1].start",
  );
  nearRefusal(
    context,
    { ...props, holders: [first!, { ...second!, site: "absent" }] },
    "affordance",
    "holders[1].site",
  );
  nearRefusal(
    context,
    { ...props, holders: [{ side: "left", site: "left" }, second!] },
    "affordance",
    "holders[0].site",
  );
  nearRefusal(
    context,
    {
      ...props,
      path: [
        props.path[0]!,
        {
          time: "end",
          pose: { position: { x: 0, y: 0, z: 2 }, rotation: IDENTITY },
        },
      ],
    },
    "reach",
    "holders[0].keys[1].",
  );
}

function nearRefusal(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare,
  kind: AutoMovieMotionHumanRefusal["kind"],
  axis: string,
): void {
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanCustody.share(context, props),
  );
  TestValidator.predicate(
    `${kind} refusal on ${axis}`,
    refusal?.kind === kind && (axis.endsWith(".") ? refusal.axis.startsWith(axis) : refusal.axis === axis),
  );
}

function onlyCourse(motion: IAutoMovieMotionHumanPrepared): IAutoMovieMotionHumanPreparedProp {
  const tracks: IAutoMovieMotionHumanPreparedProp[] = motion.tracks.filter(
    (track): track is IAutoMovieMotionHumanPreparedProp => track.type === "prop",
  );
  TestValidator.equals("one prop course", 1, tracks.length);
  return tracks[0]!;
}

type ReadGrip = (side: AutoMovieHumanSide, t: number, frame: IAutoMovieRigidTransform) => IAutoMovieVector3;

/** Observe the hands' material grip points from the displayed wrist bones. */
function prepareGrips(
  context: IAutoMovieMotionHumanActionContext,
  prop: IAutoMovieMotionHumanProp,
  motion: IAutoMovieMotionHumanPrepared,
): ReadGrip {
  const body: IAutoMovieMotionHumanBody = context.body;
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const show: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(body);
  const points: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: AutoMovieMotionHumanGrip.prepareAt(context, {
      side: "left", target: { type: "site", entity: prop.subject, site: "left" },
    })(0).goal.contact!,
    right: AutoMovieMotionHumanGrip.prepareAt(context, {
      side: "right", target: { type: "site", entity: prop.subject, site: "right" },
    })(0).goal.contact!,
  };
  return (side: AutoMovieHumanSide, t: number, frame: IAutoMovieRigidTransform): IAutoMovieVector3 => {
    const inputs: IAutoMovieMotionFrameSample[] = motion.inputs.map(
      (): IAutoMovieMotionFrameSample => sample(frame),
    );
    const wrist: IAutoMovieResolvedBone = show(
      read(t, inputs, undefined, context.entry.posture),
    )
      .bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    return AutoMovieEngineRigidTransform.preparePoint({
      position: wrist.worldPosition,
      rotation: wrist.worldRotation,
    })(points[side]);
  };
}

function sample(transform: IAutoMovieRigidTransform): IAutoMovieMotionFrameSample {
  return {
    transform,
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
}

/** Decode the public data for this two-key path, with one polynomial per axis. */
function readCourse(
  course: IAutoMovieMotionHumanPreparedProp,
  t: number,
): IAutoMovieRigidTransform {
  function vector(curve: IAutoMovieMotionHumanPreparedCurve): IAutoMovieVector3 {
    const elapsed: number = t - curve.times[0]!;
    function component(axis: number): number {
      let sum: number = 0;
      for (let power: number = curve.degree; power >= 0; --power)
        sum = elapsed * sum + curve.coefficients[axis * (curve.degree + 1) + power]!;
      return sum;
    }
    return { x: component(0), y: component(1), z: component(2) };
  }
  const log: IAutoMovieVector3 = vector(course.rotation);
  const length: number = Math.hypot(log.x, log.y, log.z);
  const f: number = length === 0 ? 0.5 : Math.sin(length / 2) / length;
  const [x, y, z, w]: readonly number[] = course.rotation.origins!;
  return {
    position: vector(course.position),
    rotation: AutoMovieEngineQuaternion.multiply(
      { x: x!, y: y!, z: z!, w: w! },
      { x: f * log.x, y: f * log.y, z: f * log.z, w: Math.cos(length / 2) },
    ),
  };
}

/** The analytic minimum-jerk share and signed yaw of the authored path. */
function expectedCourse(
  prop: IAutoMovieMotionHumanProp,
  u: number,
): IAutoMovieRigidTransform {
  const s: number = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
  const halfYaw: number = (s * TURN * Math.PI) / 360;
  return {
    position: {
      x: 0.02 * s,
      y: prop.frame.position.y + 0.015 * s,
      z: 0.36 + 0.035 * s,
    },
    rotation: { x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) },
  };
}

function expectedSite(
  prop: IAutoMovieMotionHumanProp,
  id: string,
  frame: IAutoMovieRigidTransform,
): IAutoMovieVector3 {
  const x: number = prop.affordances!.find(
    (site: IAutoMovieAffordance): boolean => site.id === id,
  )!.frame.translation.x;
  const { y, w }: IAutoMovieQuaternion = frame.rotation;
  return {
    x: frame.position.x + x * (1 - 2 * y * y),
    y: frame.position.y,
    z: frame.position.z - x * 2 * w * y,
  };
}

function assertFrame(actual: IAutoMovieRigidTransform, expected: IAutoMovieRigidTransform): void {
  assertPoint(
    "prop origin follows the quintic course",
    actual.position,
    expected.position,
    1e-8,
  );
  TestValidator.predicate(
    "prop yaw follows the signed quintic arc",
    AutoMovieEngineQuaternion.angle(actual.rotation, expected.rotation) <= 1e-6,
  );
}

function assertPoint(label: string, actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number): void {
  const residual: number = gap(actual, expected);
  TestValidator.predicate(
    `${label} (gap ${residual} m, limit ${tolerance} m)`,
    residual <= tolerance,
  );
}

function gap(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** A rigid transverse bar, with each named grip in front of its shoulder. */
function bar(
  body: IAutoMovieMotionHumanBody,
  left: number,
  right: number,
): IAutoMovieMotionHumanProp {
  const diameter: number = 0.036;
  const affordances: IAutoMovieAffordance[] = (["left", "right"] as const).map(
    (side: AutoMovieHumanSide): IAutoMovieAffordance => ({
      id: side,
      kind: "bar",
      aperture: diameter,
      symmetry: "round",
      extent: null,
      frame: {
        translation: { x: side === "left" ? left : right, y: 0, z: 0 },
        rotation: side === "left" ? { x: 0, y: 1, z: 0, w: 0 } : IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
    }),
  );
  return {
    subject: "bar",
    frame: {
      position: {
        x: 0,
        y: (body.measure.waistHeight + body.measure.shoulderHeight) / 2,
        z: 0.36,
      },
      rotation: IDENTITY,
    },
    body: { mass: 3, centerOfMass: null },
    affordances,
    points: {},
    shapes: [
      {
        id: "bar",
        kind: "capsule",
        material: "steel",
        radius: diameter / 2,
        halfLength: Math.abs(left - right) / 2 + 0.12,
        transform: {
          position: { x: (left + right) / 2, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
            90,
          ),
        },
      },
    ],
  };
}

const TURN: number = 14;
