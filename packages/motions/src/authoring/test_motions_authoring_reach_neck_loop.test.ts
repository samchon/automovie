import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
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
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { syntheticHumanPlan } from "../../../../tooling/test-runner/src/support/motions/synthetic/syntheticHumanPlan";
import { wardrobeTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/dressing/wardrobeTemplatePlanFixtures";
import { ZERO } from "../internal/reference-frames/ZERO";
import { ORIGIN as IDENTITY } from "../internal/reference-frames/ORIGIN";

/**
 * A held necklace clears the crown and transfers to the recipient at release.
 *
 * Scenarios:
 * 1. The displayed ribbon and the two holding hands clear the head. The
 *    assistant lets go before seating, while the carrying grip keeps its bar.
 * 2. The ribbon seats at the nape and keeps that position when wear takes over.
 * 3. A loop whose aperture equals the recipient's head radius is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the held passage, the change of carrier and the aperture boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Observe placed bones and prop geometry through the public performance reader.
 * @evidence contracts/development/testing.md#independent-expectations Use the two material bars, displayed head colliders, receiving nape and published film tolerances.
 */
export async function test_motions_authoring_reach_neck_loop(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const recipient: IAutoMovieMotionHumanBody = await humanFixtureBody(
    "f-small",
  );
  const position: IAutoMovieVector3 = { x: 0, y: -0.1, z: 0.4 };
  const partner = motionActionContext(recipient, {}, { at: position });
  const crown = AutoMovieMotionHumanFrame.prepareAt(partner, { target: { type: "site", site: "crown" } })(
    0,
  );
  const prop: IAutoMovieMotionHumanProp =
    wardrobeTemplatePlanFixtures.stagedWardrobeNeckLoop(crown);
  const params = {
    type: "neckLoop",
    prop: prop.subject,
    partner: "recipient",
  } as const;
  const staged = motionActionContext(body, params, {
    subject: DRESSER,
    props: [prop],
  });
  const close = AutoMovieMotionHumanPhases.sequence(staged, {
    phases: [{ name: "close", length: 1, fixed: true, event: false }],
  });
  const bearing = AutoMovieMotionHumanCustody.share(staged, {
    phases: close,
    prop: prop.subject,
    frame: { type: "world", transform: IDENTITY },
    holders: [
      { side: "left", site: "holdLeft", start: "start" },
      { side: "right", site: "holdRight", start: "start" },
    ],
    path: [{ time: "start", pose: prop.frame }],
  });
  const held: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    staged,
    {
      phases: close,
      base: AutoMovieMotionHumanBase.entered(staged, { phases: close }),
      parts: [bearing],
    },
  );
  const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, held)(
    0,
    held.inputs.map(() => ({
      transform: prop.frame,
      velocity: ZERO,
      angularVelocity: ZERO,
      acceleration: ZERO,
    })),
    undefined,
    staged.entry.posture,
  );
  function entry(loop: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanActionContext {
    return motionActionContext(body, params, {
      subject: DRESSER,
      props: [loop],
      posture,
      holds: { left: loop.subject, right: loop.subject },
      partners: [
        {
          subject: params.partner,
          body: recipient,
          plan: syntheticHumanPlan({
            duration: 3,
            posture: partner.entry.posture,
          }),
        },
      ],
    });
  }
  const context: IAutoMovieMotionHumanActionContext = entry(prop);
  const narrow: IAutoMovieMotionHumanProp = {
    ...prop,
    affordances: prop.affordances!.map((site) =>
      site.id === "opening"
        ? { ...site, width: 2 * recipient.measure.headRadius }
        : site,
    ),
  };
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.measureOverHead(entry(narrow), params),
  );
  assert.equal(refusal?.kind, "affordance");
  assert.equal(refusal?.axis, "opening");

  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: 1, fixed: true, event: false },
      { name: "lifted", length: 1, fixed: true, event: false },
      { name: "placed", length: 0.25, fixed: true, event: false },
      { name: "release", length: 0.5, fixed: true, event: false },
    ],
  });
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanReach.overHead(context, {
          ...params,
          phases,
          times: { lifted: "lifted", placed: "placed", release: "release" },
        }),
      ],
    },
  );

  const film: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "seat a staged neck ribbon",
    performers: [
      {
        subject: DRESSER, body, at: ZERO, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
      {
        subject: params.partner, body: recipient, at: position, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [prop],
    composition: AutoMovieMotionHumanChain.subject(DRESSER).play({
      name: "place-ribbon", params: {},
      template: (): IAutoMovieMotionHumanPrepared => motion,
    }).node,
  });
  for (const [name, time] of [["lifted", 1], ["placed", 2], ["release", 2.25]] as const)
    assert.equal(motion.events.find((event) => event.name === name)?.time, time);
  const assistRelease = motion.events.find(
    ({ name }) => name === "assistRelease",
  );
  assert.ok(assistRelease && assistRelease.time > 1 && assistRelease.time < 2);
  for (const [hand, site, end] of [
    ["leftHand", "holdLeft", assistRelease.time],
    ["rightHand", "holdRight", 2.25],
  ] as const) {
    const grip = motion.contacts.find(({ part }) => part === hand);
    assert.ok(grip?.support.kind === "prop");
    assert.equal(grip.support.subject, prop.subject);
    assert.equal(grip.support.point, site);
    assert.equal(grip.start, 0);
    assert.equal(grip.end, end / motion.end);
  }
  assert.deepEqual(motion.wears, [
    {
      prop: prop.subject,
      wearer: params.partner,
      bone: recipient.surfaces.regions.sternum.bone,
      start: 2.25 / motion.end,
    },
  ]);
  const show: (t: number) => IAutoMovieRigidTransform = film.prop(prop.subject);
  const dresser: (t: number) => IAutoMovieResolvedBones = film.bones(DRESSER);
  const head: IAutoMovieResolvedBones = film.bones(params.partner)(0);
  const nape = AutoMovieMotionHumanFrame.prepareAt(partner, {
    target: { type: "site", site: "nape" },
  })(0);
  const wear: IAutoMovieVector3 = prop.affordances!
    .find(({ id }) => id === "wear")!.frame.translation;
  const errors: string[] = [];
  assert.ok(show(1).position.y > crown.position.y);
  for (const time of [2, 2.25, 2.5]) {
    const point: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
      show(time),
    )(wear);
    const miss: number = AutoMovieEngineVector3.distance(point, nape.position);
    if (miss > AutoMovieEngineFilmTolerance.SITE)
      errors.push(`the wear socket misses the nape by ${miss} m at ${time} s`);
  }

  const headShapes: readonly IPlacedShape[] = atBones(
    recipient,
    head,
    ({ bone }) => bone === "head",
  );
  assert.ok(headShapes.length > 0, "the receiving head has collision geometry");
  const gaps = prop.shapes!.flatMap((shape) =>
    headShapes.map(({ pose, shape: skull }) => ({
      id: shape.id,
      pose,
      distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
        shape,
        skull,
      ),
    })),
  );
  const handles = [
    ["left", "holdLeft-bar"],
    ["right", "holdRight-bar"],
  ] as const;
  const hands = handles.map(
    ([side, handle]) => {
      const bar: IAutoMoviePhysicalShape = prop.shapes!.find(({ id }) => id === handle)!;
      const digits = body.colliders.segments
        .filter(({ bone }) => isDigit(bone, side))
        .flatMap((segment) => {
          const place: ReturnType<typeof prepareSegmentPose> = prepareSegmentPose(segment);
          return segment.shapes.map((shape) => ({
            place,
            contact: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(bar, shape),
            clearance: headShapes.map(({ pose, shape: skull }) => ({
              pose,
              distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(shape, skull),
            })),
          }));
        });
      return { side, handle, digits };
    },
  );
  for (const t of [
    0.5,
    1,
    (1 + assistRelease.time) / 2,
    assistRelease.time,
    (assistRelease.time + 2) / 2,
    2,
  ]) {
    const shown: IAutoMovieRigidTransform = show(t);
    for (const { id, pose, distance } of gaps) {
      const gap: number = distance(shown, pose);
      if (gap < -AutoMovieEngineFilmTolerance.RIGID) errors.push(`${id} enters the head by ${-gap} m at ${t} s`);
    }
    const bones: IAutoMovieResolvedBones = dresser(t);
    for (const { side, handle, digits } of hands) {
      if (side === "left" && t >= assistRelease.time) continue;
      let contact: number = Infinity;
      let clearance: number = Infinity;
      for (const digit of digits) {
        const pose: IAutoMovieRigidTransform = digit.place(bones);
        contact = Math.min(contact, digit.contact(shown, pose));
        for (const { pose: skull, distance } of digit.clearance)
          clearance = Math.min(clearance, distance(pose, skull));
      }
      if (contact > AutoMovieEngineFilmTolerance.SITE)
        errors.push(`${side} fingers miss ${handle} by ${contact} m at ${t} s`);
      if (clearance < -AutoMovieEngineFilmTolerance.SELF)
        errors.push(`${side} fingers enter the head by ${-clearance} m at ${t} s`);
    }
  }
  assert.deepEqual(errors, []);
}

function atBones(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  include: (segment: IAutoMovieMotionHumanColliders.ISegment) => boolean,
): IPlacedShape[] {
  return body.colliders.segments.filter(include).flatMap((segment) => {
    const pose: IAutoMovieRigidTransform = prepareSegmentPose(segment)(bones);
    return segment.shapes.map((shape): IPlacedShape => ({ pose, shape }));
  });
}

function prepareSegmentPose({ bone, offset, rotation }: IAutoMovieMotionHumanColliders.ISegment): (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieRigidTransform {
  const index: number = AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone];
  const local: IAutoMovieRigidTransform = { position: offset, rotation };
  return (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform =>
    AutoMovieEngineRigidTransform.prepareCompose(
      AutoMovieEngineRigidTransform.bone(bones[index]!),
    )(local);
}

function isDigit(bone: string, side: AutoMovieHumanSide): boolean {
  return bone.startsWith(side) && /^(Thumb|Index|Middle|Ring|Little)/.test(bone.slice(side.length));
}

interface IPlacedShape {
  pose: IAutoMovieRigidTransform;
  shape: IAutoMoviePhysicalShape;
}

const DRESSER: string = "dresser";
