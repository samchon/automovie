import { AutoMovieArchetypeFrame } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../test/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * A rectangular rigid collar passes a stationary head from above.
 *
 * Scenarios:
 * 1. The displayed carrying hand keeps its material grip over the pass. The
 *    collar moves along the neck axis and transfers to the neck at release.
 * 2. A width smaller than the displayed head refuses at preparation.
 * 3. A collider inside an otherwise adequate aperture blocks the pass.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the axial course, grip and wear windows, and the opening and sweep refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public Reach command, its prop course and the displayed wrist on that same course.
 * @evidence contracts/development/testing.md#independent-expectations The neck centre is midway between the displayed throat and nape, and the material handle point is fixed in the prop frame.
 */
export async function test_motions_authoring_reach_closed_collar(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const neck: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    at(rest, "nape").position, at(rest, "throat").position,
  )(0.5);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(at(rest, "crown").position, neck),
  );
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineMath.rotationBetween({ x: 0, y: 1, z: 0 }, up);
  const collar: IAutoMovieMotionHumanProp = fixture({
    position: AutoMovieEngineVector3.addScaled(
      at(rest, "crown").position,
      up,
      0.066,
    ),
    rotation,
  });
  const raw: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [collar],
      posture: rest.entry.posture,
      offset: 4,
    },
  );
  const stand = AutoMovieMotionHumanPhases.of(raw, { approach: 1, release: 0 });
  const place: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.share(
    raw,
    {
      phases: stand,
      prop: collar.subject,
      frame: { type: "world", transform: IDENTITY },
      holders: [{ side: "right", site: "hold", start: "start" }],
      path: [{ time: "start", pose: collar.frame }],
    },
  );
  const entry: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    raw,
    {
      phases: stand,
      base: AutoMovieMotionHumanBase.entered(raw, { phases: stand }),
      parts: [place],
    },
  );
  const poseAt: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, entry);
  const start: IAutoMovieMotionHumanPosture = poseAt(
    0,
    entry.inputs.map(() => sample(collar.frame)),
    undefined,
    raw.entry.posture,
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: start,
      props: [collar],
      holds: { right: collar.subject },
      offset: 4,
    },
  );
  const request = {
    garment: collar.subject,
    limb: "head",
    opening: "collar",
    held: { hand: "right", site: "hold" },
  } as const;
  const measured = AutoMovieMotionHumanReach.measureThread(context, request);
  assert.ok(
    0 < measured.opening && measured.opening < measured.clear && measured.clear < measured.end,
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 1, fixed: true, event: false },
      { name: "opening", length: 1, fixed: true, event: false },
      { name: "clear", length: 1, fixed: true, event: false },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.thread(
    context,
    {
      ...request,
      phases,
      times: { opening: "opening", clear: "clear" },
    },
  );
  assert.deepEqual(part.events, [
    { name: "collarOpening", time: 1 },
    { name: "collarClear", time: 2 },
    { name: "collarWorn", time: 3 },
  ]);
  assert.deepEqual(part.wears, [
    { prop: collar.subject, bone: "neck", start: 1 },
  ]);
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    },
  );
  const course = motion.tracks.find((track) => track.type === "prop");
  assert.ok(course);
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    context.entry.pose,
  );
  const grip = AutoMovieMotionHumanGrip.prepareAt(context, {
    side: "right", target: { type: "site", entity: collar.subject, site: "hold" },
  })(0);
  const hold: IAutoMovieAffordance = collar.affordances!.find(
    ({ id }) => id === "hold",
  )!;
  const bones = body.poseResolution.prepareBones(["rightHand"]);
  const crownKey: IAutoMovieVector3 = point(course.position, 1);
  for (const t of [1.5, 2.5, 1, 1.5]) {
    const position: IAutoMovieVector3 = point(course.position, t);
    const frame: IAutoMovieRigidTransform = { position, rotation };
    const expected: IAutoMovieVector3 = t >= 2
      ? neck
      : t === 1
        ? crownKey
        : AutoMovieEngineVector3.prepareLerp(crownKey, neck)(0.5);
    assert.ok(vclose(position, expected, 1e-9));
    const posture: IAutoMovieMotionHumanPosture = read(
      t,
      motion.inputs.map(() => sample(frame)),
      undefined,
      context.entry.posture,
    );
    const wrist = bones.map(
      display(posture),
    )[AutoMovieEngineBoneIndex.rightHand]!;
    const pad: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
      AutoMovieEngineRigidTransform.bone(wrist),
    )(grip.goal.contact!);
    const mark: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(frame)(
      hold.frame.translation,
    );
    assert.ok(vclose(pad, mark, AutoMovieEngineFilmTolerance.SITE));
  }
  const tooNarrow: IAutoMovieMotionHumanProp = {
    ...collar,
    affordances: collar.affordances!.map((site) =>
      site.id === "collar" ? { ...site, width: 0.08 } : site,
    ),
  };
  const narrow: IAutoMovieMotionHumanActionContext = {
    ...context,
    prop: () => ({ prop: tooNarrow, frame: () => collar.frame }),
  };
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.measureThread(narrow, request),
  );
  assert.equal(refusal?.kind, "reach");
  assert.equal(refusal?.axis, "opening");

  const blocked: IAutoMovieMotionHumanProp = {
    ...collar,
    shapes: [
      ...collar.shapes!,
      box("obstruction", IDENTITY.position, { x: 0.03, y: 0.03, z: 0.03 }),
    ],
  };
  const obstructed: IAutoMovieMotionHumanActionContext = {
    ...context,
    prop: () => ({ prop: blocked, frame: () => collar.frame }),
  };
  const collision = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.thread(obstructed, {
      ...request,
      phases,
      times: { opening: "opening", clear: "clear" },
    }),
  );
  assert.equal(collision?.kind, "reach");
  assert.equal(collision?.axis, "reach");
  assert.equal(collision?.value, collar.subject);
}

function fixture(frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanProp {
  const width: number = 0.34;
  const height: number = 0.32;
  const rim: number = 0.008;
  const hold: IAutoMovieAffordance = {
    id: "hold",
    kind: "handle",
    extent: null,
    grip: "power",
    symmetry: "round",
    aperture: 0.026,
    length: 0.10,
    frame: AutoMovieArchetypeFrame.facing(
      { x: -0.207, y: 0.058, z: 0.025 },
      { x: -1, y: 0.25, z: 0 },
      { x: 0, y: -0.35, z: -1 },
    ),
  };
  const opening: IAutoMovieAffordance = {
    id: "collar",
    kind: "aperture",
    extent: null,
    width,
    height,
    frame: {
      translation: { x: 0, y: 0, z: height / 2 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
        -90,
      ),
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const shapes: IAutoMoviePhysicalShape[] = [
    {
      id: "bar",
      kind: "capsule",
      material: "plastic",
      radius: 0.013,
      halfLength: 0.05,
      transform: {
        position: hold.frame.translation,
        rotation: AutoMovieEngineMath.rotationBetween(
          { x: 0, y: 1, z: 0 },
          AutoMovieArchetypeFrame.axis(hold.frame, "x"),
        ),
      },
    },
  ];
  for (const sign of [-1, 1]) {
    shapes.push(
      box(
        `edge${sign}`,
        { x: sign * (width / 2 + rim), y: 0, z: 0 },
        { x: rim, y: rim, z: height / 2 + 2 * rim },
      ),
      box(
        `end${sign}`,
        { x: 0, y: 0, z: sign * (height / 2 + rim) },
        { x: width / 2, y: rim, z: rim },
      ),
    );
  }
  return {
    subject: "collar",
    frame,
    shapes,
    points: {},
    affordances: [hold, opening],
  };
}

function box(id: string, position: IAutoMovieVector3, halfExtents: IAutoMovieVector3): IAutoMoviePhysicalShape {
  return {
    id,
    kind: "box",
    material: "plastic",
    halfExtents,
    transform: { ...IDENTITY, position },
  };
}

function at(context: IAutoMovieMotionHumanActionContext, site: string): IAutoMovieRigidTransform {
  return AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "site", site } })(
    0,
  );
}

function sample(frame: IAutoMovieRigidTransform): IAutoMovieMotionFrameSample {
  return {
    transform: frame,
    velocity: IDENTITY.position,
    angularVelocity: IDENTITY.position,
    acceleration: IDENTITY.position,
  };
}

function point(curve: IAutoMovieMotionHumanPreparedCurve, time: number): IAutoMovieVector3 {
  let segment: number = 0;
  while (segment + 1 < curve.times.length - 1 && time >= curve.times[segment + 1]!)
    ++segment;
  const elapsed: number = Math.min(time, curve.times[segment + 1]!) - curve.times[segment]!;
  function axis(channel: number): number {
    const stride: number = curve.degree + 1;
    const start: number = (segment * 3 + channel) * stride;
    let sum: number = 0;
    for (let power: number = curve.degree; power >= 0; --power)
      sum = sum * elapsed + curve.coefficients[start + power]!;
    return sum;
  }
  return { x: axis(0), y: axis(1), z: axis(2) };
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
