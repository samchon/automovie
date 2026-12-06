import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";
import { ORIGIN as IDENTITY } from "../internal/reference-frames/ORIGIN";

/**
 * Keep a fixed-site shift of a held cylinder on its existing grip producer.
 *
 * Scenarios:
 *
 * 1. Shift to a neighboring site on the cylinder after a lead-in. The arm
 *    stays at its displayed wrist over the shift, while the contact moves the
 *    prop and keeps the result after the shift.
 * 2. The bounded axial turn publishes a wrist pivot and retains custody.
 *    A turn beyond the anatomical arc and a roll without pad contact refuse.
 * 3. In playback both material sites slide along the same cylindrical axis.
 *    The next act enters holding the cylinder and carries its settled site.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the staged shift, its retained grip, and the two missing paths.
 * @evidence contracts/development/testing.md#behavioral-verification Calls custody regrip with a displayed entry and reads the prepared arm and grip outputs.
 * @evidence contracts/development/testing.md#independent-expectations Sites with identical frames except for axial position put the cylinder the opposite distance apart in their common terminal orientation. The quarter-window share comes from the minimum-jerk polynomial.
 */
export async function test_motions_authoring_custody_fixed_held_regrip(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const separation: number = 0.04;
  const cylinder: IAutoMovieMotionHumanProp = {
    subject: "cylinder",
    frame: IDENTITY,
    points: {},
    shapes: [
      {
        id: "wall",
        kind: "capsule",
        material: "solid",
        radius: 0.025,
        halfLength: 0.11,
        transform: {
          position: ZERO,
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
            x: 0, y: 0, z: 1,
          })(90),
        },
      },
    ],
    affordances: [
      testAffordance("near", "handle", ZERO, IDENTITY.rotation, {
        aperture: 0.05, radius: 0.025,
      }),
      testAffordance("far", "handle", { x: separation, y: 0, z: 0 }, IDENTITY.rotation, {
        aperture: 0.05,
      }),
    ],
  };
  const attached: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [cylinder],
      holds: { right: cylinder.subject },
      carried: {
        right: {
          position: { x: 0.015, y: 0.055, z: 0.02 },
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
            25,
          ),
        },
      },
      offset: 3,
    },
  );
  const fixture: IAutoMovieMotionHumanActionContext = {
    ...attached,
    entry: { ...attached.entry, holdSites: { right: { site: "near", grip: "power" } } },
  };
  const producer: IAutoMovieMotionHumanPropReader = fixture.prop(
    cylinder.subject,
  );
  const reads: number[] = [];
  const pinned: IAutoMovieMotionHumanPropReader = {
    prop: producer.prop,
    frame(time: number): IAutoMovieRigidTransform {
      reads.push(time);
      return producer.frame(time);
    },
  };
  const context: IAutoMovieMotionHumanActionContext = {
    ...fixture,
    prop: (): IAutoMovieMotionHumanPropReader => pinned,
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lead", length: 0.25, fixed: true },
      { name: "shift", length: 0.5, fixed: true },
      { name: "settle", length: 0.25, fixed: true },
    ],
  });
  const props = {
    phases,
    prop: cylinder.subject,
    side: "right",
    start: "shift",
    end: "settle",
  } as const;
  const shifted = AutoMovieMotionHumanCustody.regrip(context, {
    ...props,
    move: { type: "shift", site: { type: "site", site: "far" } },
  });
  assert.deepEqual(reads, [fixture.entry.time]);
  assert.equal(shifted.launches.length, 0);
  assert.equal(shifted.mounts.length, 0);
  assert.equal(shifted.wears.length, 0);
  assert.equal(shifted.events.length, 0);
  assert.deepEqual(
    shifted.holds.map(({ prop, side, start }) => ({ prop, side, start })),
    [{ prop: cylinder.subject, side: "right", start: 0 }],
  );
  assert.equal(shifted.holds[0]?.site, undefined);

  assert.equal(shifted.contacts.length, 1);
  const [grip] = shifted.contacts;
  assert.ok(grip?.inHand);
  assert.equal(grip.kind, "grip");
  assert.equal(grip.part, "rightHand");
  assert.deepEqual(grip.support, { kind: "prop", subject: cylinder.subject });
  assert.equal(grip.start, 0);
  assert.equal(grip.end, 1);

  const [arm] = shifted.tracks;
  assert.ok(arm?.type === "posture");
  assert.deepEqual(arm.channels, ["rightArm"]);
  assert.equal(arm.start, phases.time("shift"));
  assert.equal(arm.end, phases.time("settle"));
  const wrist = body.poseResolution.resolveMap(context.entry.pose)[
    AutoMovieEngineBoneIndex.rightHand
  ]!;
  const goal = arm.read(0.5).limbs.rightArm;
  assert.ok(goal?.rotation);
  assert.ok(vclose(goal.point, wrist.worldPosition, EPSILON));
  assert.ok(qclose(goal.rotation, wrist.worldRotation, EPSILON));

  const start = AutoMovieMotionHumanCustody.held(fixture, {
    prop: cylinder.subject,
    time: 0,
  });
  assert.ok(start);
  const read = (ratio: number): IAutoMovieRigidTransform =>
    AutoMovieEngineRigidTransform.prepareCompose(grip.inHand!(ratio))(
      start.offset,
    );
  const end = read(1);
  const quarter = 0.25 + 0.25 * 0.5;
  const share = 0.103515625; // 10u^3 - 15u^4 + 6u^5, u = 1/4.
  const expectedQuarter: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    start.offset.position,
    AutoMovieEngineVector3.subtract(end.position, start.offset.position),
    share,
  );
  for (const ratio of [quarter, 0.75, 0, 0.25, quarter, 1]) {
    const shown: IAutoMovieRigidTransform = read(ratio);
    assert.ok(
      vclose(
        shown.position,
        ratio === quarter
          ? expectedQuarter
          : ratio <= 0.25
            ? start.offset.position
            : end.position,
        EPSILON,
      ),
    );
  }
  const near = AutoMovieMotionHumanCustody.regrip(fixture, {
    ...props,
    move: { type: "shift", site: { type: "site", site: "near" } },
  });
  const nearOffset: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform
    .prepareCompose(near.contacts[0]!.inHand!(1))(start.offset);
  assert.ok(qclose(end.rotation, nearOffset.rotation, EPSILON));
  assert.ok(
    vclose(
      AutoMovieEngineVector3.subtract(end.position, nearOffset.position),
      AutoMovieEngineQuaternion.rotateVector(end.rotation, {
        x: -separation,
        y: 0,
        z: 0,
      }),
      EPSILON,
    ),
  );
  assert.deepEqual(reads, [fixture.entry.time]);

  const twisted = AutoMovieMotionHumanCustody.regrip(fixture, {
    ...props,
    move: { type: "twist", axis: "near", angle: 3 },
  });
  assert.ok(
    twisted.tracks.some(
      (track) => track.type === "limb" && track.pivot !== undefined,
    ),
  );
  assert.equal(twisted.holds[0]?.prop, cylinder.subject);
  assert.equal(twisted.holds[0]?.site, "near");
  assert.equal(twisted.holds[0]?.grip, "power");
  const twist = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.regrip(fixture, {
      ...props,
      move: { type: "twist", axis: "near", angle: 161 },
    }),
  );
  assert.ok(twist?.kind === "reach" && twist.axis === "move.angle");
  const roll = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.regrip(fixture, {
      ...props,
      move: { type: "roll", site: { type: "site", site: "near" } },
    }),
  );
  assert.ok(roll?.kind === "affordance" && roll.axis === "move.site");
  const missingRadius = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.regrip(fixture, {
      ...props,
      move: { type: "roll", site: { type: "site", site: "far" } },
    }),
  );
  assert.ok(
    missingRadius?.kind === "parameter" && missingRadius.axis === "move.site",
  );

  checkDisplayedShift(body, cylinder);
}

/** Observe the finite cylinder in the displayed wrist before and after the cut. */
function checkDisplayedShift(
  body: IAutoMovieMotionHumanBody,
  cylinder: IAutoMovieMotionHumanProp,
): void {
  const actor: string = "holder";
  const chain: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(actor)
    .play({
      name: "shift-cylinder",
      params: {},
      template(context): IAutoMovieMotionHumanPrepared {
        assert.deepEqual(context.entry.holdSites?.right, { site: "near", grip: "power", axialRoll: false });
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "lead", length: 0.25, fixed: true },
            { name: "shift", length: 0.5, fixed: true },
            { name: "settle", length: 0.25, fixed: true },
          ],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanBase.entered(context, { phases }),
          parts: [
            AutoMovieMotionHumanCustody.regrip(context, {
              phases,
              prop: cylinder.subject,
              side: "right",
              start: "shift",
              end: "settle",
              move: { type: "shift", site: { type: "site", site: "far" } },
            }),
          ],
        });
      },
    })
    .play({
      name: "carry-cylinder",
      params: {},
      template(context): IAutoMovieMotionHumanPrepared {
        assert.equal(context.entry.holds.right, cylinder.subject);
        assert.deepEqual(context.entry.holdSites?.right, {});
        const { translation, rotation } = context.entry.pose.root!;
        return preparedMotion.of([
          {
            type: "root",
            start: 0,
            end: 1,
            position: {
              times: [0, 1],
              width: 3,
              degree: 1,
              coefficients: [
                translation.x, 0.2, translation.y, 0, translation.z, 0,
              ],
            },
            rotation: {
              times: [0, 1],
              width: 3,
              degree: 0,
              coefficients: [0, 0, 0],
              origins: [rotation.x, rotation.y, rotation.z, rotation.w],
            },
          },
        ]);
      },
    });
  const stage: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "fixed-held-regrip",
      performers: [
        {
          subject: actor,
          body,
          at: ZERO,
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        { ...cylinder, held: { subject: actor, side: "right", site: "near" } },
      ],
      composition: chain.node,
    },
  );
  const bones: ReturnType<AutoMovieMotionHumanPerformance["bones"]> =
    stage.bones(actor);
  const nearAt: ReturnType<AutoMovieMotionHumanPerformance["site"]> =
    stage.site(cylinder.subject, "near");
  const farAt: ReturnType<AutoMovieMotionHumanPerformance["site"]> =
    stage.site(cylinder.subject, "far");
  function wristAt(t: number): IAutoMovieRigidTransform {
    const bone: IAutoMovieResolvedBone =
      bones(t)[AutoMovieEngineBoneIndex.rightHand]!;
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  }
  const opening: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(wristAt(0));
  const near: IAutoMovieRigidTransform = opening(nearAt(0));
  const far: IAutoMovieRigidTransform = opening(farAt(0));
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    far.position,
    near.position,
  );
  for (const [t, share] of [
    [1.5, 1],
    [0, 0],
    [0.25, 0],
    [0.375, 0.103515625],
    [0.5, 0.5],
    [0.75, 1],
    [1, 1],
    [1.5, 1],
  ] as const) {
    const relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(wristAt(t));
    for (const [before, shown] of [
      [near, nearAt(t)],
      [far, farAt(t)],
    ] as const) {
      const actual: IAutoMovieRigidTransform = relative(shown);
      const expected: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        before.position,
        axis,
        -share,
      );
      assert.ok(
        vclose(actual.position, expected, EPSILON),
        `material site at ${t} s`,
      );
      assert.ok(
        qclose(actual.rotation, before.rotation, EPSILON),
        `site attitude at ${t} s`,
      );
    }
  }
  assert.ok(
    AutoMovieEngineVector3.distance(farAt(1.5).position, farAt(1).position) > 0.05,
  );
}

const EPSILON: number = 1e-9;
