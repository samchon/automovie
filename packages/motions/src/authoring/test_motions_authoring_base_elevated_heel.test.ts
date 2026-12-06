import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Fit and retain a displayed heel on a tilted, fixed face above the floor.
 *
 * Scenarios:
 * 1. The heel reaches the face and opposes its outward normal through the
 *    published window, while the opposite foot stays planted. The toe joint
 *    remains separated from the station.
 * 2. A target without a finite face, a moving fixture, a replacement heel
 *    placement and an inherited heel with incorrect attitude each refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the retained heel, opposite floor plant and unsupported targets.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public stance entry, composes its prepared part and measures the displayed anatomical socket, normal and toe bone.
 * @evidence contracts/development/testing.md#independent-expectations A separately posed ankle defines a reachable nonhorizontal face. Scene geometry, the ground foot's entry point and the engine film tolerances give the expectations.
 */
export async function test_motions_authoring_base_elevated_heel(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const raised: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    limbs: {},
    joints: {
      ...Object.fromEntries(
        standing.entry.pose.joints.map(
          ({ bone, flexion, abduction, twist }: IAutoMovieJointPose) =>
            [bone, [flexion ?? 0, abduction ?? 0, twist ?? 0]] as const,
        ),
      ),
      leftUpperLeg: [35, 0, 0],
      leftLowerLeg: [55, 0, 0],
      leftFoot: [-6, 0, 0],
    },
  };
  const display = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    standing.entry.pose,
  );
  const heel = surface(body.surfaces.sockets.heelLeft);
  const floor = surface(body.surfaces.sockets.heelRight);
  const raisedPose = display(raised);
  const entryHeel = heel(raisedPose);
  const support = heel(
    display({
      ...raised,
      joints: { ...raised.joints, leftFoot: [6, 0, 0] },
    }),
  );
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const outward = AutoMovieEngineVector3.scale(support.normal, -1);
  const opposition = -Math.cos(
    AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI / 180,
  );
  assert.ok(support.point.y > 0.025, "the station is elevated");
  const entryAlignment = AutoMovieEngineVector3.dot(entryHeel.normal, outward);
  assert.ok(
    entryAlignment > opposition,
    `the entry heel requires an attitude adjustment (normal dot ${entryAlignment})`,
  );
  const fixture: IAutoMovieMotionHumanProp = {
    subject: "heelPad",
    fixed: true,
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: { face: { point: support.point, normal: outward } },
    affordances: [
      {
        id: "face",
        kind: "surface",
        width: 0.06,
        depth: 0.06,
        extent: null,
        frame: AutoMovieEngineTransform.of(
          support.point,
          AutoMovieEngineMath.rotationBetween(up, outward),
        ),
      },
    ],
  };
  const contact: IAutoMovieMotionHumanSupport.IContact = {
    part: "leftFoot",
    kind: "bear",
    socket: "heel",
    target: { kind: "prop", subject: fixture.subject, point: "face" },
  };
  const planted: IAutoMovieMotionHumanSupport.IContact = {
    part: "rightFoot",
    kind: "bear",
  };
  const stances: readonly IAutoMovieMotionHumanSupport.IStance[] = [
    { contacts: [planted, contact], duration: 0.5, event: "set" },
    { contacts: [planted, contact], duration: 0.5 },
  ];
  const context = scene(fixture);
  const base = AutoMovieMotionHumanBase.support(context, { stances });
  assert.deepEqual(
    base.contacts.find(({ part }) => part === "leftFoot"),
    {
      part: "leftFoot",
      kind: "plant",
      socket: "heel",
      start: 0.5,
      end: 1,
      support: { kind: "prop", subject: "heelPad", point: "face" },
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "stance", length: 1, fixed: true, event: false }],
  });
  const plan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const floorEntry = floor(raisedPose).point;
  for (let frame = 24; frame >= 12; --frame) {
    const time = frame / 24;
    const pose = display(read(time, [], undefined, context.entry.posture));
    const shownHeel = heel(pose);
    const shownToe = body.poseResolution.resolveMap(
      pose,
    )[AutoMovieEngineBoneIndex.leftToes]!;
    assert.ok(AutoMovieEngineVector3.distance(shownHeel.point, support.point) <=
      AutoMovieEngineFilmTolerance.SITE, `heel on the fixture at ${time} s`);
    assert.ok(
      AutoMovieEngineVector3.dot(shownHeel.normal, outward) <= opposition,
      `heel opposes the fixture normal at ${time} s`,
    );
    assert.ok(
      AutoMovieEngineVector3.distance(shownToe.worldPosition, support.point) > 0.05,
      `toe joint is clear of the heel station at ${time} s`,
    );
    assert.ok(AutoMovieEngineVector3.distance(floor(pose).point, floorEntry) <=
      AutoMovieEngineFilmTolerance.SLIP, `opposite floor foot holds at ${time} s`);
  }

  const moving: IAutoMovieMotionHumanProp = {
    ...fixture,
    motion: (time) => ({ ...fixture.frame, position: { x: time, y: 0, z: 0 } }),
  };
  for (const unsuitable of [{ ...fixture, affordances: [] }, moving]) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanBase.support(scene(unsuitable), { stances }),
    );
    assert.equal(refusal?.kind, "affordance");
    assert.equal(refusal?.axis, "stances.heel");
  }
  const replacement = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.support(context, {
      stances: [
        stances[0]!,
        { contacts: [planted, { ...contact, step: true }] },
      ],
    }),
  );
  assert.equal(replacement?.kind, "parameter");
  assert.equal(replacement?.axis, "stances.heel");

  const inheritedFace: IAutoMovieMotionHumanProp = {
    ...fixture,
    affordances: fixture.affordances!.map((face) => ({
      ...face,
      frame: { ...face.frame, translation: entryHeel.point },
    })),
  };
  const inherited = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.support(scene(inheritedFace, true), { stances }),
  );
  assert.equal(inherited?.kind, "reach");
  assert.equal(inherited?.axis, "stances.heel");

  function surface(site: IAutoMovieHumanoidSurfaces.IFrame):
      (pose: IAutoMoviePose) => IAutoMovieHumanoidSurfaces.IPlaceResult {
    const index = AutoMovieEngineBoneIndex[site.bone];
    const place = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      site,
    );
    return (pose) => place(body.poseResolution.resolveMap(pose)[index]!);
  }

  function scene(
    prop: IAutoMovieMotionHumanProp,
    inherited: boolean = false,
  ): IAutoMovieMotionHumanActionContext {
    const staged = motionActionContext(
      body,
      {},
      {
        props: [prop],
        posture: raised,
        pose: raisedPose,
        supports: [
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
          {
            part: "leftFoot",
            kind: "plant",
            support: inherited
              ? { kind: "prop", subject: prop.subject, point: "face" }
              : { kind: "ground" },
          },
        ],
      },
    );
    return {
      ...staged,
      prop: (subject) => ({
        ...staged.prop(subject),
        restsThrough: (time) => prop.motion === undefined && time <= 1,
      }),
    };
  }
}
