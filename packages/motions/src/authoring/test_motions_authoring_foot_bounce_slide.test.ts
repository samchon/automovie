import { AutoMovieArchetypeUprightPiano } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Check prepared foot actions against displayed soles, pedals and contact windows.
 *
 * Scenarios:
 * 1. A seated heel bounces over a planted ball, then rests through the partial beat.
 * 2. A yawed sole follows a rest-to-rest slide with bearing and plant windows.
 * 3. A hinged damper pedal follows repeated partial presses about a fixed heel.
 * 4. A translating pedal reaches full travel and releases about a fixed ankle.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the four foot actions and the support each case observes.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares each public foot command on a stored human body and reads its displayed sockets, contact windows or refusals.
 * @evidence contracts/development/testing.md#independent-expectations Compares displayed travel with the authored lift, minimum-jerk slide, rotated piano plate and translating plate. Checks the released foot immediately before the track ends and the direct posture beneath it at the half-open boundary.
 */
export async function test_motions_authoring_foot_bounce_slide(): Promise<void> {
  await checkHeelBounce();
  await checkSoleSlide();
  await checkHingedPedal();
  await checkTranslatingPedal();
}

/**
 * Raise a seated heel in repeated beats with the ball planted.
 *
 * Scenarios:
 * 1. Two complete beats at 2 Hz reach the authored heel height with a fixed
 *    ball. Both ends of the sole rest through the partial beat, the following
 *    seated hold and the film endpoint.
 * 2. A standing entry, reversed window, zero rate and unreachable lift refuse.
 *
 */
async function checkHeelBounce(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = seatedContext(body);
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "bounce", length: 1.25, fixed: true },
      { name: "rest", length: 0.25, fixed: true },
    ],
  });
  const lift: number = 0.015;
  const props = {
    phases,
    side: "left",
    start: "bounce",
    end: "rest",
    rate: 2,
    lift,
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanFoot.bounce(context, props);
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.seat(context, { phases }),
      parts: [part],
    },
  );
  const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const sockets = AutoMovieMotionHumanFoot.prepareSockets(context, {
    side: "left",
  });
  const show = (t: number): IAutoMovieMotionHumanFoot.ISocket[] =>
    sockets(posture(t, [], undefined, context.entry.posture));
  const [heel, ball] = sockets();
  const tolerance: number = AutoMovieEngineFilmTolerance.SLIP;
  for (const t of [
    1.375, 1.25, 1.125, 1, 0.875, 0.75, 0.625, 0.5, 0.375, 0.25, 0.125, 0,
  ]) {
    const [, held] = show(t);
    assert(
      vclose(held!.point, ball!.point, tolerance),
      `ball wanders at ${t} s`,
    );
  }
  for (const t of [0.25, 0.75])
    assert(nclose(show(t)[0]!.point.y - heel!.point.y, lift, tolerance), `heel peak at ${t} s`);
  for (const t of [0, 0.5, 1, 1.125, 1.25, 1.375])
    assert(vclose(show(t)[0]!.point, heel!.point, tolerance), `heel rests at ${t} s`);

  // Film playback holds the final seat tracks beyond their action-local window.
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "heel-bounce",
    performers: [{
      subject: "a",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "heel-bounce",
      template: (): IAutoMovieMotionHumanPrepared => motion,
      params: {},
    }).node,
  });
  const [finalHeel, finalBall] = sockets(take.posture("a")(take.end));
  assert(
    vclose(finalHeel!.point, heel!.point, tolerance),
    "heel rests at the film end",
  );
  assert(
    vclose(finalBall!.point, ball!.point, tolerance),
    "ball rests at the film end",
  );

  assert.equal(part.contacts[0]?.kind, "plant");
  assert.equal(part.contacts[0]?.socket, "ball");
  assert.deepEqual(
    refusal(() => AutoMovieMotionHumanFoot.bounce(standing, props)),
    ["base", "base"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.bounce(context, { ...props, end: "bounce" }),
    ),
    ["parameter", "to"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.bounce(context, { ...props, rate: 0 }),
    ),
    ["parameter", "rate"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.bounce(context, { ...props, lift: 1 }),
    ),
    ["reach", "lift"],
  );

  const countedPhases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "bounce",
        length: AutoMovieMotionHumanFoot.bounceDuration({ count: 3, rate: 5 }),
        fixed: true,
      },
      { name: "rest", length: 0.15, fixed: true },
    ],
  });
  const countedProps = {
    phases: countedPhases,
    start: "bounce",
    end: "rest",
    side: "left",
    count: 3,
    angle: 6,
  } as const;
  const counted = AutoMovieMotionHumanFoot.bounce(context, countedProps);
  const countedMotion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: countedPhases,
    base: AutoMovieMotionHumanBase.seat(context, { phases: countedPhases }),
    parts: [counted],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, countedMotion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones(["leftFoot"]);
  const posed = (t: number) => read(t, [], undefined, context.entry.posture);
  const entry = bones.map(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex.leftFoot]!.worldRotation;
  const peak = AutoMovieEngineQuaternion.multiply(
    entry,
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(6),
  );
  const angleBound = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180;
  for (const t of [0.1, 0.3, 0.5]) {
    const posture = posed(t);
    const rotation = bones.map(
      display(posture),
    )[AutoMovieEngineBoneIndex.leftFoot]!.worldRotation;
    assert(
      AutoMovieEngineQuaternion.angle(rotation, peak) <= angleBound,
      `rocker peak at ${t} s`,
    );
    assert(
      vclose(sockets(posture)[1]!.point, ball!.point, tolerance),
      `ball retained at ${t} s`,
    );
  }
  for (const t of [0.2, 0.4, 0.6, 0.7])
    assert(vclose(sockets(posed(t))[0]!.point, heel!.point, tolerance), `heel lowers at ${t} s`);
  assert.equal(counted.contacts[0]?.socket, "ball");
  assert.equal(countedPhases.time("rest"), 0.6);
  assert.equal(
    counted.events.find(({ name }) => name === "heelDown")?.time,
    0.6,
  );
  assert(
    nclose(counted.events.find(({ name }) => name === "heelPeak")!.time, 0.1),
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.bounce(context, { ...countedProps, count: 2.5 }),
    ),
    ["parameter", "count"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.bounce(context, { ...countedProps, angle: 180 }),
    ),
    ["reach", "angle"],
  );
}

/**
 * Move a loaded sole along the floor on a rest-to-rest quintic.
 *
 * Scenarios:
 * 1. A yawed performer slides the left sole along the root's forward axis.
 *    The sole stays above the rigid penetration bound and holds the stop.
 * 2. The prepared windows declare a bearing foot then a plant, with an
 *    explicit ball or heel when selected. The displayed slide passes audit.
 * 3. Out-of-order times, normal travel and a destination past reach refuse.
 *
 */
async function checkSoleSlide(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const distance: number = 0.05;
  function prepare(context: IAutoMovieMotionHumanActionContext) {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "slide", length: 1, fixed: true },
        { name: "stop", length: 0.25, fixed: true },
      ],
    });
    return {
      phases,
      side: "left",
      start: "slide",
      end: "stop",
      along: { x: 0, y: 0, z: distance },
    } as const;
  }
  function template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
    const props = prepare(context);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: props.phases,
      base: AutoMovieMotionHumanBase.entered(context, props),
      parts: [AutoMovieMotionHumanFoot.slide(context, props)],
    });
  }
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "foot-slide",
    performers: [{
      subject: "a",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 90,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "foot-slide",
      anchor: "slide",
      template,
      params: {},
    }).node,
  });
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { yaw: 90 },
  );
  const pose: (t: number) => IAutoMovieMotionHumanPosture = take.posture("a");
  const sockets = AutoMovieMotionHumanFoot.prepareSockets(context, {
    side: "left",
  });
  const original: IAutoMovieVector3 = sockets()[1]!.point;
  for (const [t, progress] of [
    [0.25, 53 / 512],
    [0.5, 0.5],
    [1, 1],
    [1.125, 1],
  ]) {
    const shown: IAutoMovieMotionHumanFoot.ISocket[] = sockets(pose(t!));
    const expected: IAutoMovieVector3 = {
      ...original,
      x: original.x + distance * progress!,
    };
    assert(
      vclose(shown[1]!.point, expected, AutoMovieEngineFilmTolerance.RIGID),
      `slide path at ${t} s`,
    );
  }
  for (let frame: number = 0; frame <= 30; ++frame)
    for (const { point } of sockets(pose(frame / 24)))
      assert(point.y >= -AutoMovieEngineFilmTolerance.RIGID, `sole sinks at frame ${frame}`);
  const report: IAutoMovieMotionHumanVerdicts.IReport = AutoMovieMotionHumanVerdicts.read(
    take,
    24,
  );
  assert(report.clean, AutoMovieMotionHumanVerdicts.describe(report));

  const props = prepare(context);
  for (const socket of ["ball", "heel"] as const) {
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFoot.slide(
      context,
      { ...props, part: socket },
    );
    assert.deepEqual(
      part.contacts.map((contact) => [
        contact.kind,
        contact.socket,
        contact.start,
        contact.end,
      ]),
      [
        ["bear", socket, 0, 0.8],
        ["plant", socket, 0.8, 1],
      ],
    );
  }
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.slide(context, { ...props, end: "slide" }),
    ),
    ["parameter", "to"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.slide(context, {
        ...props,
        along: { x: 0, y: 0.1, z: 0 },
      }),
    ),
    ["parameter", "along"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.slide(context, {
        ...props,
        along: { x: 0, y: 0, z: 2 },
      }),
    ),
    ["reach", "along"],
  );
}

/**
 * Rock a foot against the stock upright piano's hinged damper pedal.
 *
 * Scenarios:
 *
 * 1. Two partial presses follow the rotated plate with a fixed heel.
 *    Released, peak, hold and half-ramp reads replay out of order.
 * 2. The prepared part publishes the articulation, contact and hold events.
 * 3. The heel, ball and toe return to their entry points before the track ends.
 *    The motion's final second keeps that release, while the same track end
 *    inside a longer motion gives way to the direct joints beneath it.
 * 4. An incompatible drive, overlapping holds, travel past the hinge limit and
 *    a displaced plate refuse.
 */
async function checkHingedPedal(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const seated: IAutoMovieMotionHumanActionContext = seatedContext(body);
  const sockets = AutoMovieMotionHumanFoot.prepareSockets(seated, {
    side: "right",
  });
  const released: IAutoMovieMotionHumanFoot.ISocket[] = sockets();
  const [heel, ball] = released;
  const piano = AutoMovieArchetypeUprightPiano.create();
  const plate = piano.affordances.find(({ id }) => id === "damperPedal")!;
  const hinge = piano.affordances.find(({ id }) => id === "damperPedalHinge")!;
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    180,
  );
  const placement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    ball!.point,
    AutoMovieEngineQuaternion.rotateVector(rotation, plate.frame.translation),
  );
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    placement,
    AutoMovieEngineQuaternion.rotateVector(rotation, hinge.frame.translation),
  );
  function on(position: IAutoMovieVector3): IAutoMovieMotionHumanActionContext {
    const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "piano",
      piano,
      { position, rotation, fixed: true },
    );
    return motionActionContext(
      body,
      {},
      {
        posture: seated.entry.posture,
        base: seated.entry.base,
        supports: seated.entry.supports,
        props: [prop],
      },
    );
  }
  const context: IAutoMovieMotionHumanActionContext = on(placement);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "pedal", length: 2, fixed: true }],
  });
  const props = {
    phases,
    side: "right",
    target: { type: "site", entity: "piano", site: "damperPedal" },
    articulation: "damperPedalHinge",
    presses: [
      { start: 0.5, end: 0.75, share: 0.5 },
      { start: 1.25, end: 1.5, share: 0.25 },
    ],
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFoot.pedal(
    context,
    props,
  );
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.seat(context, { phases }),
      parts: [part],
    },
  );
  const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const beneath: IAutoMovieMotionHumanPosture = context.entry.posture;
  const show = (t: number): IAutoMovieMotionHumanFoot.ISocket[] =>
    sockets(posture(t, [], undefined, beneath));
  const tolerance: number = AutoMovieEngineFilmTolerance.RIGID;
  const insideEnd: number = AutoMovieEngineMath.adjacentFloat64(
    phases.end,
    false,
  );
  const reads: readonly (readonly [number, number])[] = [
    [1.75, 0.125],
    [0.5, 0.5],
    [0.25, 0.25],
    [1.25, 0.25],
    [1, 0],
    [0.625, 0.5],
    [0, 0],
    [insideEnd, 0],
    [0.5, 0.5],
  ];
  for (const [time, share] of reads) {
    const [shownHeel, shownBall] = show(time);
    const angle: number = (hinge.travel! * share * Math.PI) / 180;
    const fromHinge: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      shownBall!.point,
      pivot,
    );
    // The released plate and the hinge share a height. Its normal after a
    // positive rotation around world -X is (0, cos(angle), -sin(angle)).
    const gap: number = fromHinge.y * Math.cos(angle) - fromHinge.z * Math.sin(angle);
    assert(
      nclose(gap, 0, tolerance),
      `ball is ${gap} m from the plate at ${time} s`,
    );
    assert(
      vclose(shownHeel!.point, heel!.point, tolerance),
      `heel at ${time} s`,
    );
  }
  const beforeEnd: IAutoMovieMotionHumanFoot.ISocket[] = show(insideEnd);
  const atEnd: IAutoMovieMotionHumanFoot.ISocket[] = show(phases.end);
  const extended = AutoMovieMotionHumanEvaluator.prepareRead(body, {
    ...motion,
    end: phases.end + 0.25,
  });
  const atInteriorEnd: IAutoMovieMotionHumanFoot.ISocket[] = sockets(
    extended(phases.end, [], undefined, beneath),
  );
  const direct: IAutoMovieMotionHumanFoot.ISocket[] = sockets({
    ...beneath,
    limbs: {},
  });
  for (const [i, { socket, point }] of released.entries()) {
    assert(
      vclose(beforeEnd[i]!.point, point, tolerance),
      `${socket} at release`,
    );
    assert(
      vclose(atEnd[i]!.point, point, tolerance),
      `${socket} held at the motion's end`,
    );
    assert(
      vclose(atInteriorEnd[i]!.point, direct[i]!.point, tolerance),
      `${socket} beneath at the interior track end`,
    );
  }
  assert.deepEqual(part.events, [
    { name: "down1", time: 0.5 },
    { name: "up1", time: 0.75 },
    { name: "down2", time: 1.25 },
    { name: "up2", time: 1.5 },
  ]);
  assert.equal(part.drives[0]?.articulation, "damperPedalHinge");
  assert.equal(part.contacts[0]?.socket, "ball");
  assert.deepEqual(part.contacts[0]?.support, {
    kind: "prop",
    subject: "piano",
    point: "damperPedal",
  });
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.pedal(context, {
        ...props,
        articulation: "damperPedal",
      }),
    ),
    ["affordance", "articulation"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.pedal(context, {
        ...props,
        presses: [props.presses[0], { start: 0.75, end: 1 }],
      }),
    ),
    ["parameter", "presses[1]"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.pedal(context, {
        ...props,
        presses: [{ ...props.presses[0], share: 1.01 }],
      }),
    ),
    ["parameter", "presses[0]"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanFoot.pedal(
        on({
          ...placement,
          x: placement.x + 1,
        }),
        props,
      ),
    ),
    ["reach", "target"],
  );
}

/**
 * Press a translating plate about a fixed ankle.
 *
 * Scenarios:
 *
 * 1. A press without a hold reaches full travel and immediately releases.
 * 2. At both half-travel seconds and just before the track ends, the ball
 *    follows the plate and the ankle stays at its displayed entry point.
 */
async function checkTranslatingPedal(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const seated: IAutoMovieMotionHumanActionContext = seatedContext(body);
  const sockets = AutoMovieMotionHumanFoot.prepareSockets(seated, {
    side: "left",
  });
  const ball: IAutoMovieVector3 = sockets()[1]!.point;
  const depth: number = 0.008;
  const rotation = AutoMovieEngineQuaternion.identity();
  const plate: IAutoMovieAffordance = {
    id: "plate",
    kind: "pedal",
    extent: null,
    width: 0.05,
    depth: 0.1,
    travel: depth,
    frame: { translation: ball, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "plate",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation },
    points: {},
    affordances: [plate],
    fixed: true,
    articulateSite: (_id: string, state: Readonly<Record<string, number>>): IAutoMovieAffordance => ({
      ...plate,
      frame: {
        ...plate.frame,
        translation: { ...ball, y: ball.y - (state.plate ?? 0) },
      },
    }),
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: seated.entry.posture,
      base: seated.entry.base,
      supports: seated.entry.supports,
      props: [prop],
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "pedal", length: 1, fixed: true }],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFoot.pedal(
    context,
    {
      phases,
      side: "left",
      pivot: "ankle",
      target: { type: "site", entity: "plate", site: "plate" },
      articulation: "plate",
      presses: [{ start: 0.5, end: 0.5 }],
    },
  );
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.seat(context, { phases }),
      parts: [part],
    },
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    context.entry.pose,
  );
  const bones = body.poseResolution.prepareBones(["leftFoot"]);
  const insideEnd: number = AutoMovieEngineMath.adjacentFloat64(
    phases.end,
    false,
  );
  const samples: readonly (readonly [number, number])[] = [
    [0.5, 1],
    [0.75, 0.5],
    [0.25, 0.5],
    [insideEnd, 0],
  ];
  for (const [time, share] of samples) {
    const posture: IAutoMovieMotionHumanPosture = read(
      time,
      [],
      undefined,
      context.entry.posture,
    );
    const ankle: IAutoMovieVector3 = bones.map(
      display(posture),
    )[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
    const shown: IAutoMovieVector3 = sockets(posture)[1]!.point;
    assert(
      vclose(
        ankle,
        context.entry.feet.left.ankle,
        AutoMovieEngineFilmTolerance.RIGID,
      ),
      `ankle at ${time} s`,
    );
    assert(
      nclose(
        shown.y,
        ball.y - depth * share,
        AutoMovieEngineFilmTolerance.RIGID,
      ),
      `ball on the translating plate at ${time} s`,
    );
  }
  assert.deepEqual(part.events, [
    { name: "down1", time: 0.5 },
    { name: "up1", time: 0.5 },
  ]);
}

/** Place the prepared body in a stationary seat with both feet supported. */
function seatedContext(body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanActionContext {
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: {
      x: 0,
      y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
      z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
    },
    yaw: 0,
    depth: 0.45,
  };
  const seated: IAutoMovieMotionHumanBase.IPreparedSeating =
    AutoMovieMotionHumanBase.prepareSeating(standing, { seat });
  return motionActionContext(
    body,
    {},
    {
      posture: seated.read(seated.times.seated),
      base: { kind: "seated", seat },
      supports: [
        ...standing.entry.supports,
        {
          part: "seat",
          kind: "seat",
          support: { kind: "ground", height: seat.at.y },
        },
      ],
    },
  );
}

/** Read the refusal kind and input axis from the public boundary. */
function refusal(run: () => unknown): readonly (string | undefined)[] {
  const caught: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return [caught?.kind, caught?.axis];
}
