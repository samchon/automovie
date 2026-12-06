import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Verify an independently authored floor palm on a two-knee descent.
 *
 * Scenarios:
 * 1. Land both knees, then hinge and land one palm on its finite floor face.
 * 2. The displayed palm keeps its material place and attitude through the hold.
 * 3. An early arrival, point-only or raised site, and unsupported half kneel refuse.
 *
 * @evidence contracts/development/testing.md#behavioral-verification The in-memory stage drives public Base, Authoring and displayed pose readers.
 * @evidence contracts/development/testing.md#independent-expectations The named world face, authored times and independently displayed supports bound the event order, pad contact and retained plants.
 */
export async function test_motions_authoring_base_kneel_floor_palm(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  // The pad sits forward and just inside the right knee's sagittal line.
  const point: IAutoMovieVector3 = { x: -0.065, y: 0, z: 0.16 };
  const rotation = AutoMovieEngineQuaternion.identity();
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const floor: IAutoMovieMotionHumanProp = {
    subject: "floorPad",
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation },
    points: { palm: { point, normal: up } },
    affordances: [
      {
        id: "palm",
        kind: "surface",
        extent: null,
        width: 0.22,
        depth: 0.22,
        frame: AutoMovieEngineTransform.of(point, rotation),
      },
    ],
  };
  const context: IAutoMovieMotionHumanActionContext = onStage(floor);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 1.25, fixed: true, event: false },
      { name: "first", length: 0.85, fixed: true, event: false },
      { name: "second", length: 0.9, fixed: true, event: false },
      { name: "palm", length: 0.75, fixed: true, event: false },
    ],
  });
  const times = { contact: "first", settled: "second" } as const;
  const palm = {
    side: "right",
    prop: floor.subject,
    site: "palm",
    arrival: "palm",
  } as const;
  const options = {
    phases,
    times,
    knees: "both",
    hands: "floor",
    palm,
  } as const;
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.kneelDown(context, options),
    parts: [],
  });
  const knee: number = phases.time("second");
  const arrival: number = phases.time("palm");
  for (const [name, time] of [
    ["kneeContact", phases.time("first")],
    ["secondKnee", knee],
    ["palmContact", arrival],
  ] as const)
    assert.ok(nclose(motion.events.find((event) => event.name === name)!.time, time));

  const window = motion.contacts.find(
    ({ part, kind }) => part === "rightHand" && kind === "bear",
  );
  assert.ok(window?.material);
  assert.ok(nclose(window.start * motion.end, arrival));
  assert.equal(window.end, 1);
  assert.deepEqual(window.support, {
    kind: "prop",
    subject: floor.subject,
    point: "palm",
    carries: false,
  });
  const { SITE, SITE_ATTITUDE, RIGID, SLIP } = AutoMovieEngineFilmTolerance;
  assert.ok(
    window.material.clearance >= -RIGID && window.material.clearance <= SITE,
  );
  for (const part of ["leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot"] as const)
    assert.ok(motion.contacts.some((item) =>
      item.part === part && item.support.kind === "ground" &&
      item.start <= knee / motion.end && item.end === 1,
    ), `${part} retains its ground window`);

  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const show = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    context.entry.pose,
  );
  const hand = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "palm",
    "flat",
  );
  const at = (t: number): IAutoMovieMotionHumanPosture => read(
    t,
    [],
    undefined,
    context.entry.posture,
  );
  const first = at(knee);
  const firstPose = show(first);
  assert.ok(hand(firstPose).point.y > SITE);
  assert.ok(
    vclose(hand(firstPose).point, hand(show(at(knee - 1e-6))).point, SLIP),
  );
  const support = body.poseResolution.prepareBones([
    "leftLowerLeg",
    "rightLowerLeg",
    "leftFoot",
    "rightFoot",
  ]);
  const reference = support.map(firstPose);
  const land = hand(show(at(arrival)));
  for (const t of [
    (knee + arrival) / 2,
    motion.end - 0.01,
    arrival,
    arrival + 0.2,
  ]) {
    const posture = at(t);
    const pose = show(posture);
    const bones = support.map(pose);
    for (const bone of [
      "leftLowerLeg",
      "rightLowerLeg",
      "leftFoot",
      "rightFoot",
    ] as const) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      assert.ok(
        vclose(
          bones[index]!.worldPosition,
          reference[index]!.worldPosition,
          SLIP,
        ),
        `${bone} at ${t}`,
      );
      assert.ok(
        AutoMovieEngineQuaternion.angle(bones[index]!.worldRotation, reference[index]!.worldRotation) <= SITE_ATTITUDE * Math.PI / 180,
      );
    }
    if (t < arrival) {
      assert.ok(hand(pose).point.y > land.point.y + SITE);
      continue;
    }
    assert.ok(posture.pitch > first.pitch);
    const drawn = hand(pose);
    assert.ok(vclose(drawn.point, land.point, SLIP));
    assert.ok(
      Math.hypot(drawn.point.x - point.x, drawn.point.z - point.z) <= SITE,
    );
    assert.ok(
      AutoMovieEngineVector3.dot(drawn.normal, up) <= -Math.cos(SITE_ATTITUDE * Math.PI / 180),
    );
  }

  refuse(
    context,
    { ...options, palm: { ...palm, arrival: "second" } },
    "parameter",
    "palm.arrival",
  );
  refuse(context, { ...options, knees: "one" }, "affordance", "hands");
  const site = floor.affordances![0]!;
  refuse(
    onStage({ ...floor, affordances: [{ ...site, width: 0, depth: 0 }] }),
    options,
    "affordance",
    "palm.site",
  );
  refuse(
    onStage({
      ...floor,
      affordances: [
        {
          ...site,
          frame: AutoMovieEngineTransform.of({ ...point, y: 0.04 }, rotation),
        },
      ],
    }),
    options,
    "affordance",
    "palm.site",
  );

  function onStage(fixture: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanActionContext {
    const entry = motionActionContext(body, {}, { props: [fixture] });
    return {
      ...entry,
      settled: true,
      prop: (subject) => ({ ...entry.prop(subject), restsThrough: () => true }),
    };
  }

  function refuse(
    entry: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IKneelDown<"approach" | "first" | "second" | "palm" | "start" | "end">,
    kind: string,
    axis: string,
  ): void {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanBase.kneelDown(entry, props),
    );
    assert.equal(refusal?.kind, kind);
    assert.equal(refusal?.axis, axis);
  }
}
