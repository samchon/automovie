import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Seat a held box by its bottom site, then release and open the hand.
 *
 * Scenarios:
 *
 * 1. Seat the box on a horizontal support with the authored heading. Read its
 *    bottom from the displayed wrist at arrival, dwell and release.
 * 2. The grip holds through the dwell. The finger opens only after arrival
 *    and the later release instant. Re-read the arrival after opening.
 * 3. Refuse a negative attitude bound and a release before arrival.
 *
 */
export async function test_motions_authoring_custody_place_rest(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
  ).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing,
    joints: {
      ...standing.joints,
      rightUpperArm: [35, 22, 0],
      rightLowerArm: [75, 0, 0],
      rightIndexProximal: [60, 0, 0],
    },
  };
  const pose: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const handOf: ReturnType<typeof body.poseResolution.prepareBones> =
    body.poseResolution.prepareBones(["rightHand"]);
  const hand: IAutoMovieResolvedBone =
    handOf.map(pose(posture))[AutoMovieEngineBoneIndex.rightHand]!;
  const atEntry: IAutoMovieRigidTransform = {
    position: hand.worldPosition,
    rotation: hand.worldRotation,
  };
  const heading: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0.025, y: -0.01, z: 0.015 },
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(atEntry.rotation),
      heading,
    ),
  };
  const origin: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareCompose(atEntry)(carried).position;
  const halfHeight: number = 0.02;
  const bottom: IAutoMovieVector3 = { x: 0, y: -halfHeight, z: 0 };
  const support: IAutoMovieVector3 = {
    ...origin,
    y: origin.y - halfHeight - 0.015,
  };
  const box: IAutoMovieMotionHumanProp = {
    subject: "box",
    frame: { position: origin, rotation: heading },
    points: {},
    affordances: [
      {
        id: "bottom",
        kind: "surface",
        frame: {
          translation: bottom,
          rotation: AutoMovieEngineQuaternion.identity(),
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
      },
    ],
    shapes: [
      {
        kind: "box",
        id: "body",
        material: "wood",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        halfExtents: { x: 0.025, y: halfHeight, z: 0.025 },
      },
    ],
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture,
      props: [box],
      holds: { right: box.subject },
      carried: { right: carried },
    },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.3, release: 0.4 },
  );
  const placement: IAutoMovieMotionHumanCustody.IPlace = {
    phases,
    prop: box.subject,
    side: "right",
    via: "bottom",
    target: {
      type: "rest",
      on: { type: "world", transform: { position: support, rotation: heading } },
    },
    freedom: { type: "fixed" },
    setback: 0.02,
    start: "start",
    time: "contact",
    holdEnd: "release",
    end: "end",
  };
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.place(context, placement);
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    },
  );
  const contact: number = phases.time("contact");
  const release: number = phases.time("release");
  const finger = part.tracks.find(
    (track) => track.type === "joint" && track.bone === "rightIndexProximal",
  );
  const grip = part.contacts.find(
    (window) => window.kind === "grip" && window.part === "rightHand",
  );
  TestValidator.predicate(
    "the grip ends and the opening track starts at release after contact",
    grip !== undefined && finger !== undefined &&
      nclose(grip.end * phases.end, release) &&
      nclose(finger.start, release) && release > contact,
  );

  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const opened: IAutoMovieMotionHumanPosture = read(
    release + (phases.end - release) / 4,
    [],
    undefined,
    posture,
  );
  TestValidator.predicate(
    "the index opens after release",
    opened.joints.rightIndexProximal![0] <
      read(contact, [], undefined, posture).joints.rightIndexProximal![0],
  );
  for (const time of [contact, (contact + release) / 2, release, contact]) {
    const shown: IAutoMovieResolvedBone = handOf.map(
      pose(read(time, [], undefined, posture)),
    )[AutoMovieEngineBoneIndex.rightHand]!;
    const displayed: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose({
        position: shown.worldPosition,
        rotation: shown.worldRotation,
      })(carried);
    const base: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      displayed.position,
      AutoMovieEngineQuaternion.rotateVector(displayed.rotation, bottom),
    );
    TestValidator.predicate(
      `the box bottom is seated within the film bounds at ${time} s`,
      AutoMovieEngineVector3.distance(base, support) <= AutoMovieEngineFilmTolerance.SITE &&
        (AutoMovieEngineQuaternion.angle(displayed.rotation, heading) * 180) /
          Math.PI <= AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
    );
  }
  const badAttitude = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.place(context, { ...placement, attitude: -1 }),
  );
  TestValidator.predicate(
    "the attitude bound must be nonnegative",
    badAttitude?.kind === "parameter" && badAttitude.axis === "attitude",
  );
  const earlyRelease = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.place(context, {
      ...placement,
      holdEnd: "start",
    }),
  );
  TestValidator.predicate(
    "a release before arrival is refused",
    earlyRelease?.kind === "parameter" && earlyRelease.axis === "stages",
  );
}
