import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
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

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { wardrobeTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/dressing/wardrobeTemplatePlanFixtures";
import { ZERO } from "../internal/reference-frames/ZERO";
import { ORIGIN as IDENTITY } from "../internal/reference-frames/ORIGIN";

const { stagedWardrobeHelmet } = wardrobeTemplatePlanFixtures;

/**
 * A held helmet clears the crown and seats between its two side grips.
 *
 * Scenarios:
 * 1. The posed hands carry the shell from entry and keep their grips as it
 *    clears the crown, descends and seats.
 * 2. Wearing starts when both grips release at the authored cue.
 * 3. A reversed clock and a missing wear socket refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Pin the two grip windows, the crown clearance and the refusal conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Prepare the public overhead reach, then read the rigid course and the displayed head and hands at its cues and between them.
 * @evidence contracts/development/testing.md#independent-expectations Shell depth sets the crown clearance, the authored cues fix contact and wear, and the shell and grip geometry set the material and attitude bounds.
 */
export async function test_motions_authoring_reach_over_head(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const origin = motionActionContext(body, {});
  const crown: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(origin, {
    target: { type: "site", site: "crown" },
  })(0);
  const helmet: IAutoMovieMotionHumanProp = stagedWardrobeHelmet(crown);
  const context: IAutoMovieMotionHumanActionContext = heldHelmet(body, helmet);
  const input = { prop: helmet.subject, wear: "wear" } as const;
  const measured = AutoMovieMotionHumanReach.measureOverHead(context, input);
  assert.ok(0 < measured.lifted && measured.lifted < measured.placed);
  assert.ok(measured.placed < measured.release);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 2, fixed: true, event: false },
      { name: "above", length: 1, fixed: true, event: false },
      { name: "seated", length: 0.4, fixed: true, event: false },
      { name: "open", length: 0.6, fixed: true, event: false },
    ],
  });
  const props = {
    ...input,
    phases,
    times: { lifted: "above", placed: "seated", release: "open" },
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.overHead(
    context,
    props,
  );
  assert.deepEqual(part.events, [
    { name: "lifted", time: 2 },
    { name: "placed", time: 3 },
    { name: "release", time: 3.4 },
  ]);
  assert.deepEqual(part.wears, [
    { prop: helmet.subject, bone: "head", start: 3.4 / phases.end },
  ]);
  const gripWindows = part.contacts.filter(({ kind }) => kind === "grip");
  assert.equal(gripWindows.length, 2);
  for (const side of ["left", "right"] as const)
    assert.ok(gripWindows.some(({ part, start, end }) =>
      part === `${side}Hand` && start === 0 && nclose(end * phases.end, 3.4),
    ));
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: preparedMotion.part(),
    parts: [part],
  });
  const course = motion.tracks.find((track) => track.type === "prop");
  assert.ok(course);
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const pose = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const contacts = (["left", "right"] as const).map((side) => {
    const id: string = side === "left" ? "brace" : "hold";
    const site: IAutoMovieAffordance = helmet.affordances!.find((site) => site.id === id)!;
    const grip = AutoMovieMotionHumanGrip.prepareAt(context, {
      side, target: { type: "site", entity: helmet.subject, site: id },
    })(0);
    const local: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(
      helmet.frame,
    )({ position: grip.goal.point, rotation: grip.goal.rotation! });
    return { side, site, point: grip.goal.contact!, local };
  });
  const wear: IAutoMovieAffordance = helmet.affordances!.find(
    ({ id }) => id === "wear",
  )!;
  for (const time of [3, 2, 2.5, 3.2, 0, 3] as const) {
    const frame: IAutoMovieRigidTransform = {
      position: readVector(course.position, time).vector,
      rotation: readCourseRotation(course.rotation, time),
    };
    const surface = AutoMovieEngineRigidTransform.prepareCompose(frame)({
      position: wear.frame.translation,
      rotation: wear.frame.rotation,
    });
    const normal = AutoMovieEngineQuaternion.rotateVector(crown.rotation, UP);
    const gap = AutoMovieEngineVector3.subtract(
      surface.position,
      crown.position,
    );
    const height = AutoMovieEngineVector3.dot(gap, normal);
    if (time >= 3) {
      assert.ok(
        AutoMovieEngineVector3.length(gap) <= AutoMovieEngineFilmTolerance.SITE,
      );
      assert.ok(
        AutoMovieEngineQuaternion.angle(
          AutoMovieEngineQuaternion.multiply(crown.rotation, { x: 0, y: 0, z: 1, w: 0 }),
          surface.rotation,
        ) <= (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
      );
    } else if (time > 0) {
      // At the apex the rim is clear of the crown; halfway down, a stop
      // quintic has traversed exactly half its distance along the normal.
      const depth: number = 0.14 - 0.02 + AutoMovieEngineFilmTolerance.SITE;
      assert.ok(
        nclose(
          height,
          time === 2 ? depth : depth / 2,
          AutoMovieEngineFilmTolerance.RIGID,
        ),
      );
    }
    const bones = body.poseResolution.resolveMap(
      pose(
        read(
          time,
          motion.inputs.map(() => sample(frame)),
          undefined,
          context.entry.posture,
        ),
      ),
    );
    checkMaterial(body, bones, helmet, frame);
    for (const { side, site, point, local } of contacts) {
      const wrist: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
      const displayed = AutoMovieEngineRigidTransform.preparePoint({
        position: wrist.worldPosition, rotation: wrist.worldRotation,
      })(point);
      const wall = AutoMovieEngineRigidTransform.preparePoint(frame)(
        site.frame.translation,
      );
      assert.ok(
        AutoMovieEngineVector3.distance(displayed, wall) <= AutoMovieEngineFilmTolerance.SITE,
        `${side} grip misses ${site.id} at ${time} s`,
      );
      const attitude = AutoMovieEngineRigidTransform.prepareCompose(frame)(
        local,
      ).rotation;
      assert.ok(
        AutoMovieEngineQuaternion.angle(wrist.worldRotation, attitude) <=
          (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
        `${side} wrist turns away from ${site.id} at ${time} s`,
      );
    }
  }
  const reversed = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.overHead(context, {
      ...props,
      times: { ...props.times, lifted: "seated" },
    }),
  );
  assert.equal(reversed?.axis, "times");
  const missing = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.measureOverHead(context, {
      ...input,
      wear: "absent",
    }),
  );
  assert.equal(missing?.kind, "affordance");
  assert.equal(missing?.axis, "wear");
}

/** Enter with both hands fitted to the helmet's side bars. */
function heldHelmet(
  body: IAutoMovieMotionHumanBody,
  helmet: IAutoMovieMotionHumanProp,
): IAutoMovieMotionHumanActionContext {
  const context = motionActionContext(body, {}, { props: [helmet] });
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 1,
    release: 0,
  });
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const part = AutoMovieMotionHumanCustody.share(context, {
    phases,
    prop: helmet.subject,
    frame: { type: "world", transform: IDENTITY },
    holders: sides.map((side) => ({
      side,
      site: side === "left" ? "brace" : "hold",
      start: "start" as const,
    })),
    path: [{ time: "start", pose: helmet.frame }],
  });
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    },
  );
  const posture: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(
    0,
    motion.inputs.map(() => sample(helmet.frame)),
    undefined,
    context.entry.posture,
  );
  return motionActionContext(
    body,
    {},
    {
      posture,
      props: [helmet],
      holds: { right: helmet.subject, left: helmet.subject },
    },
  );
}

/** Decode the exposed polynomial segments at arbitrary seconds. */
function readVector(
  curve: IAutoMovieMotionHumanPreparedCurve,
  t: number,
): { vector: IAutoMovieVector3; segment: number } {
  let segment: number = 0;
  while (segment + 1 < curve.times.length - 1 && t >= curve.times[segment + 1]!)
    ++segment;
  const elapsed: number = Math.min(t, curve.times[segment + 1]!) - curve.times[segment]!;
  const stride: number = curve.degree + 1;
  function axis(i: number): number {
    const start: number = (segment * 3 + i) * stride;
    let sum: number = 0;
    for (let power: number = curve.degree; power >= 0; --power)
      sum = sum * elapsed + curve.coefficients[start + power]!;
    return sum;
  }
  return { vector: { x: axis(0), y: axis(1), z: axis(2) }, segment };
}

function readCourseRotation(
  curve: IAutoMovieMotionHumanPreparedCurve,
  time: number,
): IAutoMovieRigidTransform["rotation"] {
  const { vector: { x, y, z }, segment } = readVector(curve, time);
  const [a, b, c, d] = curve.origins!.slice(segment * 4, (segment + 1) * 4);
  const angle: number = Math.hypot(x, y, z);
  const scale: number = angle === 0 ? 0.5 : Math.sin(angle / 2) / angle;
  return AutoMovieEngineQuaternion.multiply(
    { x: a!, y: b!, z: c!, w: d! },
    { x: scale * x, y: scale * y, z: scale * z, w: Math.cos(angle / 2) },
  );
}

/** Check the visible head and digit shapes against the actual rigid shell. */
function checkMaterial(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  helmet: IAutoMovieMotionHumanProp,
  frame: IAutoMovieRigidTransform,
): void {
  for (const segment of body.colliders.segments) {
    if (segment.bone !== "head" &&
        !/^(left|right)(Thumb|Index|Middle|Ring|Little)/.test(segment.bone))
      continue;
    const bone = bones[AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone]];
    if (bone === undefined) continue;
    const local = AutoMovieEngineRigidTransform.prepareCompose({
      position: bone.worldPosition, rotation: bone.worldRotation,
    })({ position: segment.offset, rotation: segment.rotation });
    for (const figure of segment.shapes)
      for (const shell of helmet.shapes ?? []) {
        const gap: number = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(figure, shell)(
          local,
          frame,
        );
        assert.ok(
          gap >= -AutoMovieEngineFilmTolerance.RIGID,
          `${segment.bone} penetrates the shell by ${-gap} m`,
        );
      }
  }
}

function sample(transform: IAutoMovieRigidTransform): IAutoMovieMotionFrameSample {
  return {
    transform,
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
