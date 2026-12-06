import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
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
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * A staged sleeve passes the hand through the aperture in either direction.
 *
 * Scenarios:
 * 1. A rigid sleeve aligns the displayed grip at the cue in either direction.
 * 2. Reversed cues, unknown openings and unsupported footwear entry refuse.
 * 3. A soft sleeve cannot use its rigid rest aperture as a passage target.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the staged passes and the conditions that refuse.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises measurement and preparation through Reach against typed garment fixtures.
 * @evidence contracts/development/testing.md#independent-expectations Reads the displayed grip against the jacket's local opening plane and places the soft rim away from that plane.
 */
export async function test_motions_authoring_reach_thread(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const posed = body.poseResolution.resolveMap(context.entry.pose);
  const shoulder = AutoMovieEngineVector3.prepareLerp(
    posed[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
    posed[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
  )(0.5);
  const model = AutoMovieArchetypeStageJacket.create({
    id: "jacket",
    width: 0.39,
    depth: 0.3,
    sleeveWidth: 0.19,
    sleeveLength: 0.04,
    length: 0.48,
    zipTravel: 0.15,
  });
  const jacket: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "jacket",
    model,
    {
      at: { x: shoulder.x, y: shoulder.y - 0.085, z: shoulder.z + 0.1 },
      yaw: 0,
    },
  );
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [jacket],
    },
  );
  const opening: IAutoMovieAffordance = model.affordance("leftSleeveOpening");
  const aperture = AutoMovieEngineRigidTransform.prepareCompose(jacket.frame)({
    position: opening.frame.translation,
    rotation: opening.frame.rotation,
  });
  const relative = AutoMovieEngineRigidTransform.prepareRelative(aperture);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  for (const direction of ["on", "off"] as const) {
    const input = {
      limb: "leftArm",
      garment: jacket.subject,
      opening: opening.id,
      direction,
    } as const;
    const measured = AutoMovieMotionHumanReach.measureThread(entry, input);
    assert.ok(0 < measured.opening && measured.opening < measured.clear);
    assert.ok(measured.clear < measured.end);
    const phases = AutoMovieMotionHumanPhases.sequence(entry, {
      phases: [
        {
          name: "approach",
          length: 2 * measured.opening,
          fixed: true,
          event: false,
        },
        {
          name: "opening",
          length: 2 * (measured.clear - measured.opening),
          fixed: true,
          event: false,
        },
        {
          name: "clear",
          length: measured.end - measured.clear,
          fixed: true,
          event: false,
        },
      ],
    });
    const props = {
      ...input,
      phases,
      times: { opening: "opening", clear: "clear" },
    } as const;
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.thread(
      entry,
      props,
    );
    const start: number = phases.time("opening");
    const clear: number = phases.time("clear");
    assert.deepEqual(part.events, [
      { name: "opening", time: start },
      { name: "clear", time: clear },
    ]);
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
      entry,
      {
        phases,
        base: preparedMotion.part(),
        parts: [part],
      },
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const gripPoint = (wrist: IAutoMovieResolvedBone): IAutoMovieVector3 => {
      const point: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint({
        position: wrist.worldPosition, rotation: wrist.worldRotation,
      })(body.surfaces.sockets.gripLeft.point);
      return relative({
        position: point,
        rotation: wrist.worldRotation,
      }).position;
    };
    const grip = (time: number): IAutoMovieVector3 => {
      const bones = body.poseResolution.resolveMap(
        display(read(time, [], undefined, entry.entry.posture)),
      );
      return gripPoint(bones[AutoMovieEngineBoneIndex.leftHand]!);
    };
    const crossing: IAutoMovieVector3 = grip(start);
    const passed: IAutoMovieVector3 = grip(clear);
    assert.ok(
      Math.abs(crossing.z) <= AutoMovieEngineFilmTolerance.SITE,
      `the posed ${direction} grip misses the opening plane by ${crossing.z} m`,
    );
    assert.ok(Math.abs(crossing.x) < opening.width! / 2);
    assert.ok(0 < crossing.y && crossing.y < opening.height!);
    assert.ok((direction === "on" ? -passed.z : passed.z) > 0.02);
    assert.ok(
      AutoMovieEngineVector3.distance(
        grip(0), gripPoint(posed[AutoMovieEngineBoneIndex.leftHand]!),
      ) <= AutoMovieEngineFilmTolerance.SITE,
      "the approach starts at the displayed entry grip",
    );
    assert.ok(nclose(grip(start).z, crossing.z));
    const badClock = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanReach.thread(entry, {
        ...props,
        times: { opening: "clear", clear: "opening" },
      }),
    );
    assert.equal(badClock?.axis, "times");
    const missing = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanReach.measureThread(entry, {
        ...input,
        opening: "missing",
      }),
    );
    assert.equal(missing?.kind, "affordance");
    assert.equal(missing?.axis, "opening");
  }
  const standing = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.measureThread(entry, {
      limb: "leftLeg",
      garment: jacket.subject,
      opening: "opening",
      direction: "off",
    }),
  );
  assert.equal(standing?.kind, "base");
  assert.equal(standing?.axis, "base");

  const cloth: IAutoMovieMotionHumanProp = {
    ...jacket,
    soft: {
      type: "indexed-cloth",
      version: 1,
      id: "displaced-rim",
      units: "meter",
      rest: [2, 0, 0, 2, 0.2, 0, 2, 0.2, 0.2],
      mass: [0.01, 0.01, 0.01],
      indices: [0, 1, 2],
      rims: { [opening.id]: 0 },
      solver: {
        fixedStepDuration: 1 / 60,
        gravity: { x: 0, y: 0, z: 0 },
        drag: 0,
        iterations: 2,
        stretchCompliance: 0.001,
        referenceSpeed: 0.025,
        maxSteps: 180,
      },
      anchors: [],
      states: [],
      colliders: [],
      wind: null,
      selfCollision: false,
    },
  };
  const softEntry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [cloth], posture: entry.entry.posture, pose: entry.entry.pose },
  );
  const input = {
    limb: "leftArm",
    garment: cloth.subject,
    opening: opening.id,
  } as const;
  const phases = AutoMovieMotionHumanPhases.sequence(softEntry, {
    phases: [
      { name: "approach", length: 1, fixed: true, event: false },
      { name: "opening", length: 1, fixed: true, event: false },
      { name: "clear", length: 1, fixed: true, event: false },
    ],
  });
  for (const prepare of [
    () => AutoMovieMotionHumanReach.measureThread(softEntry, input),
    () =>
      AutoMovieMotionHumanReach.thread(softEntry, {
        ...input,
        phases,
        times: { opening: "opening", clear: "clear" },
      }),
  ]) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, prepare);
    assert.equal(refusal?.kind, "affordance");
    assert.equal(refusal?.axis, "opening");
    assert.equal(refusal?.value, opening.id);
  }
}
