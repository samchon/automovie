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
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ORIGIN as IDENTITY } from "../internal/reference-frames/ORIGIN";

/**
 * A single capture transfers a rigid collar from the neck to a free hand.
 *
 * Scenarios:
 * 1. The collar is stationary while the hand approaches, retains its pose
 *    at capture and rises along the neck axis without re-seating in the hand.
 * 2. The displayed wear reader closes at the capture despite the prop's
 *    original wear declaration, and the hand retains custody afterwards.
 * 3. A different displayed wearing bone or an undersized aperture refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the capture boundary, motion and refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public Reach.thread in a scene with a real wear-to-grip transfer and observes the public prop and bone poses.
 * @evidence contracts/development/testing.md#independent-expectations The collar ascends along the displayed neck-to-crown line and preserves the offset measured at capture.
 */
export async function test_motions_authoring_reach_remove_closed_collar(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { subject: ACTOR },
  );
  const neck: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    region(rest, "nape"), region(rest, "throat"),
  )(0.5);
  const crown: IAutoMovieVector3 = region(rest, "crown");
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(crown, neck),
  );
  const frame: IAutoMovieRigidTransform = {
    position: neck,
    rotation: AutoMovieEngineMath.rotationBetween({ x: 0, y: 1, z: 0 }, up),
  };
  const neckBone = body.poseResolution.prepareBones(["neck"]).map(
    rest.entry.pose,
  )[AutoMovieEngineBoneIndex.neck]!;
  const prop: IAutoMovieMotionHumanProp = {
    ...rigidCollar(frame),
    worn: { subject: ACTOR, bone: "neck", offset: AutoMovieEngineRigidTransform.prepareRelative(
      AutoMovieEngineRigidTransform.bone(neckBone),
    )(frame) },
  };
  const request = {
    garment: COLLAR,
    limb: "head",
    opening: "opening",
    direction: "off",
    held: { hand: "right", site: "handle" },
  } as const;
  const observation: { reader?: IAutoMovieMotionHumanPropReader } = {};
  const film = new AutoMovieMotionHumanPerformance({
    seed: "remove rigid collar",
    performers: [{ subject: ACTOR, body, at: IDENTITY.position, yaw: 0, proficiency: { type: "level", level: "trained" } }],
    props: [prop],
    composition: AutoMovieMotionHumanChain.subject(ACTOR).play({
      name: "remove", anchor: "remove", params: {},
      template: (context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => {
        const measure = AutoMovieMotionHumanReach.measureThread(context, request);
        assert.ok(measure.opening > 0 && measure.clear > measure.opening && measure.end > measure.clear);
        const phases = AutoMovieMotionHumanPhases.sequence(context, { phases: [
          { name: "approach", length: 1, fixed: true, event: false },
          { name: "capture", length: 1, fixed: true, event: false },
          { name: "clear", length: 1, fixed: true, event: false },
        ] });
        const removed: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.thread(context, {
          ...request, phases, times: { opening: "capture", clear: "clear" },
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases, base: AutoMovieMotionHumanBase.entered(context, { phases }), parts: [removed],
        });
      },
    }).play({
      name: "observe-custody", params: {},
      template: (context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => {
        observation.reader = context.prop(COLLAR);
        return preparedMotion.of([]);
      },
    }).node,
  });
  const history: IAutoMovieMotionHumanPropReader | undefined = observation.reader;
  assert.ok(history);
  const captured: number = film.time({ of: "remove", event: "grip" });
  const cleared: number = film.time({ of: "remove", event: "collarClear" });
  const read = film.prop(COLLAR);
  const wrist = film.preparePerformer(ACTOR).prepareBones(["rightHand"]);
  assert.deepEqual(history.wearerAt?.(captured - 1e-5), {
    subject: ACTOR,
    bone: "neck",
  });
  assert.deepEqual(history.wearerAt?.(captured), {
    subject: ACTOR,
    bone: "neck",
  });
  assert.equal(history.holderAt?.(captured), undefined);
  assert.equal(history.wearerAt?.(captured + 1e-5), undefined);
  assert.deepEqual(history.holderAt?.(captured + 1e-5), {
    subject: ACTOR,
    side: "right",
  });
  assert.ok(
    vclose(read(captured - 1e-5).position, read(captured + 1e-5).position, 1e-4),
  );
  assert.ok(
    vclose(read(captured).position, neck, AutoMovieEngineFilmTolerance.SITE),
  );
  const capture = AutoMovieEngineRigidTransform.prepareRelative(AutoMovieEngineRigidTransform.bone(
    wrist(captured)[AutoMovieEngineBoneIndex.rightHand]!,
  ))(read(captured));
  const final: IAutoMovieRigidTransform = read(cleared);
  const rise: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    final.position,
    read(captured).position,
  );
  const height: number = AutoMovieEngineVector3.dot(rise, up);
  assert.ok(
    height > AutoMovieEngineVector3.distance(crown, neck) - AutoMovieEngineFilmTolerance.SITE,
  );
  assert.ok(
    vclose(
      rise,
      AutoMovieEngineVector3.scale(up, height),
      AutoMovieEngineFilmTolerance.SITE,
    ),
  );
  // A stop-to-stop minimum-jerk segment has share 10u^3 - 15u^4 + 6u^5.
  // State the quarter, midpoint and three-quarter values independently. Take
  // them out of sequence and read the midpoint again after the late values.
  const path = AutoMovieEngineVector3.prepareLerp(
    read(captured).position,
    final.position,
  );
  const angularTolerance: number =
    1 - Math.cos(AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI / 360);
  for (const [phase, share] of [
    [1, 1],
    [0.5, 0.5],
    [0.25, 53 / 512],
    [0.75, 459 / 512],
    [0.5, 0.5],
    [1.25, 1],
  ] as const) {
    const time: number = captured + phase * (cleared - captured);
    const shown: IAutoMovieRigidTransform = read(time);
    const expected: IAutoMovieVector3 = path(share);
    assert.ok(
      vclose(shown.position, expected, AutoMovieEngineFilmTolerance.SITE),
      `collar at ${time} s misses its axial path by ${AutoMovieEngineVector3.distance(shown.position, expected) * 1000} mm`,
    );
    const hand: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      wrist(time)[AutoMovieEngineBoneIndex.rightHand]!,
    );
    const relative: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(hand)(
      shown,
    );
    assert.ok(
      vclose(
        capture.position,
        relative.position,
        AutoMovieEngineFilmTolerance.SITE,
      ),
      `the collar slips in the hand at ${time} s`,
    );
    assert.ok(
      qclose(frame.rotation, shown.rotation, angularTolerance),
      `the collar tilts off its starting attitude at ${time} s`,
    );
    assert.ok(
      qclose(capture.rotation, relative.rotation, angularTolerance),
      `the grip changes its material attitude at ${time} s`,
    );
  }
  const removal = film.segments(ACTOR)[0]!.motion;
  assert.equal(removal.holds.filter((held) => held.prop === COLLAR).length, 1);
  assert.equal(removal.wears.length, 0);

  const wrong: IAutoMovieMotionHumanActionContext = {
    ...rest,
    prop: () => ({
      ...history,
      wearerAt: () => ({ subject: ACTOR, bone: "head" }),
    }),
  };
  const wrongBone = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.measureThread(wrong, request),
  );
  assert.equal(wrongBone?.axis, "opening");
  const narrow: IAutoMovieMotionHumanActionContext = {
    ...rest,
    prop: () => ({
      ...history,
      prop: {
        ...prop,
        affordances: prop.affordances!.map(
          (site: IAutoMovieAffordance): IAutoMovieAffordance =>
            site.id === "opening" ? { ...site, width: 0.08 } : site,
        ),
      },
    }),
  };
  const tooSmall = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.measureThread(narrow, request),
  );
  assert.equal(tooSmall?.kind, "reach");
}

function rigidCollar(frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanProp {
  const width: number = 0.34;
  const height: number = 0.32;
  const rim: number = 0.008;
  const handle: IAutoMovieAffordance = {
    id: "handle",
    kind: "handle",
    extent: null,
    grip: "power",
    symmetry: "round",
    aperture: 0.026,
    length: 0.1,
    frame: AutoMovieArchetypeFrame.facing(
      { x: -0.207, y: 0.058, z: 0.025 },
      { x: -1, y: 0.25, z: 0 },
      { x: 0, y: -0.35, z: -1 },
    ),
  };
  const opening: IAutoMovieAffordance = {
    id: "opening",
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
        position: handle.frame.translation,
        rotation: AutoMovieEngineMath.rotationBetween(
          { x: 0, y: 1, z: 0 },
          AutoMovieArchetypeFrame.axis(handle.frame, "x"),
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
    subject: COLLAR,
    frame,
    shapes,
    points: {},
    affordances: [handle, opening],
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

function region(context: IAutoMovieMotionHumanActionContext, site: string): IAutoMovieVector3 {
  return AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "site", site } })(
    0,
  ).position;
}

const ACTOR: string = "actor";
const COLLAR: string = "collar";
