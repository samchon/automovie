import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandExplicitDirection,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionFrameTarget as IFrame,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../internal/locomotion/prepareStandPosture";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";


/**
 * The frame owner reads the body-relative hand places from the body's own
 * measures: `behindHead`, `chinOnFists` and `aboveKnee`.
 *
 * Scenarios, on each stored person standing:
 *
 * 1. `behindHead`: a flat hand laid on each palm's place (fingers along its +Z,
 *    palm against its +Y) reaches the midline through the `headBack` region
 *    within 1 mm and no farther, measured from the posed colliders, so the
 *    two hands' fingertips meet there; each place lies
 *    behind the head link on its own side, +Y pointing back (against the body's
 *    heading) and +Z toward the midline and up the head (its link's +Y).
 * 2. `chinOnFists`: the right fist's place is the `chin` region's point with its
 *    normal; the left's lies one hand breadth straight below it, +Y down.
 * 3. `aboveKnee`: the place lies half the body's hand length above the knee along
 *    the thigh, on its front (+Y ahead), +Z running toward the knee; with
 *    `normal` `up` it is the same point with +Y world up.
 * 4. The places ride the body: with the posture so far crouched (hips and knees
 *    flexed), `aboveKnee` follows the bent thigh, still half a hand length
 *    above its knee.
 * 5. A place with no side is refused on `target.side`, and a leg taking a hand's
 *    place on `target.limb`.
 * 6. Reading the places again, in reverse order, gives the same frames.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each place's frame, its riding of the body and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on place targets and compares them with the body's own bones, regions and measures.
 * @evidence contracts/development/testing.md#independent-expectations Each expected value is built from the link and region frames and the measure fields, not from the owner's construction.
 */
export async function test_motions_authoring_frame_place_body(): Promise<void> {
  for (const name of humanFixture.NAMES) {
    const body = await humanFixtureBody(name);
    const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
      ZERO,
      0,
    );
    const entry: IAutoMovieMotionHumanActionContext<object> =
      motionActionContext(body, {}, { subject: "a", posture: rest });
    const crouched: IAutoMovieMotionHumanPosture = {
      ...rest,
      limbs: {},
      joints: {
        ...rest.joints,
        leftUpperLeg: [70, 0, 0],
        rightUpperLeg: [70, 0, 0],
        leftLowerLeg: [100, 0, 0],
        rightLowerLeg: [100, 0, 0],
      },
    };
    const context: IAutoMovieMotionHumanActionContext<object> = {
      ...entry,
      carrier: {
        name: "stand",
        posture: (t) => (t < 0.5 ? rest : crouched),
        frame: () => ({
          transform: {
            position: rest.root,
            rotation: AutoMovieEngineQuaternion.identity(),
          },
          velocity: ZERO,
          acceleration: ZERO,
          angularVelocity: ZERO,
        }),
      },
      beneath: [
        prepareHumanPart({
          tracks: [
            {
              type: "posture",
              name: "crouch",
              slot: 0,
              over: false,
              channels: ["leftLeg", "rightLeg"],
              driven: ["leftLeg", "rightLeg"],
              start: 0.5,
              end: 2,
              read: () => crouched,
            },
          ],
        }),
      ],
    };
    const m = body.measure;
    const read = (
      target: IFrame,
      time: number = 0,
    ): IAutoMovieRigidTransform =>
      Frame.prepareAt(context, { target })(time);
    const axis = (
      frame: IAutoMovieRigidTransform,
      v: IAutoMovieVector3,
    ): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, v);
    const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const heading: IAutoMovieVector3 = Z;

    // 1. Behind the head.
    const head: IAutoMovieRigidTransform = read({ type: "link", link: "head" });
    const leftHead: IAutoMovieRigidTransform = read({
      type: "place",
      name: "behindHead",
      side: "left",
    });
    const rightHead: IAutoMovieRigidTransform = read({
      type: "place",
      name: "behindHead",
      side: "right",
    });
    const midline: IAutoMovieRigidTransform = read({
      type: "site",
      site: "headBack",
    });
    // How far a flat hand laid on a place reaches past the midline, metres.
    const past = (
      side: AutoMovieHumanSide,
      frame: IAutoMovieRigidTransform,
    ): number => {
      const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        axis(head, X),
        side === "left" ? -1 : 1,
      );
      return (
        flatHandReach(
          entry,
          side,
          inward,
          axis(frame, Z),
          AutoMovieEngineVector3.scale(axis(frame, Y), -1),
        ) -
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(frame.position, midline.position),
          AutoMovieEngineVector3.scale(inward, -1),
        )
      );
    };
    const overs: number[] = [past("left", leftHead), past("right", rightHead)];
    TestValidator.predicate(
      `${name}: each hand behind the head reaches the midline and no farther (${overs.map((over: number): string => (over * 1000).toFixed(2)).join(", ")} mm past it)`,
      overs.every((over: number): boolean => over <= 0.001 && over > -0.001) &&
        [leftHead, rightHead].every(
          (frame: IAutoMovieRigidTransform): boolean =>
            frame.position.z < head.position.z &&
            AutoMovieEngineVector3.dot(axis(frame, Y), heading) < 0 &&
            AutoMovieEngineVector3.dot(axis(frame, Z), axis(head, Y)) > 0,
        ) &&
        AutoMovieEngineVector3.dot(axis(leftHead, Z), axis(head, X)) < 0 &&
        AutoMovieEngineVector3.dot(axis(rightHead, Z), axis(head, X)) > 0 &&
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(
            leftHead.position,
            rightHead.position,
          ),
          axis(head, X),
        ) > 0,
    );
    // 2. Chin on fists.
    const chin: IAutoMovieRigidTransform = read({ type: "site", site: "chin" });
    const upper: IAutoMovieRigidTransform = read({
      type: "place",
      name: "chinOnFists",
      side: "right",
    });
    const lower: IAutoMovieRigidTransform = read({
      type: "place",
      name: "chinOnFists",
      side: "left",
    });
    TestValidator.predicate(
      `${name}: the fists stack one hand breadth apart under the chin`,
      vclose(upper.position, chin.position, 1e-12) &&
        vclose(axis(upper, Y), axis(chin, Y), 1e-9) &&
        vclose(
          AutoMovieEngineVector3.subtract(upper.position, lower.position),
          { x: 0, y: m.handBreadth, z: 0 },
          1e-12,
        ) &&
        vclose(axis(lower, Y), { x: 0, y: -1, z: 0 }, 1e-9),
    );

    // 3. and 4. Above the knee, standing and crouched.
    const braced = (
      time: number,
      side: AutoMovieHumanSide,
    ): boolean => {
      const thigh: IAutoMovieRigidTransform = read(
        { type: "link", link: `${side}UpperLeg` },
        time,
      );
      const knee: IAutoMovieVector3 = read(
        { type: "link", link: `${side}LowerLeg` },
        time,
      ).position;
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(knee, thigh.position),
      );
      const skin: IAutoMovieRigidTransform = read(
        { type: "place", name: "aboveKnee", side },
        time,
      );
      const pressed: IAutoMovieRigidTransform = read(
        { type: "place", name: "aboveKnee", side, normal: "up" },
        time,
      );
      const facing: IAutoMovieVector3 = axis(thigh, Z);
      // The ray onto the skin runs along the thigh link's own front axis, so
      // the station holds to the link's tilt off the hip-knee line: 2 mm.
      return (
        nclose(
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(knee, skin.position),
            toward,
          ),
          m.hand / 2,
          2e-3,
        ) &&
        AutoMovieEngineVector3.dot(axis(skin, Y), facing) > 0 &&
        AutoMovieEngineVector3.dot(axis(skin, Z), toward) > 0 &&
        vclose(pressed.position, skin.position, 1e-12) &&
        vclose(axis(pressed, Y), Y, 1e-9) &&
        nclose(AutoMovieEngineVector3.dot(axis(pressed, Z), Y), 0, 1e-9)
      );
    };
    TestValidator.predicate(
      `${name}: the brace lies half a hand above the knee on the thigh's front`,
      braced(0, "left") && braced(0, "right"),
    );
    TestValidator.predicate(
      `${name}: the brace rides the bent thigh`,
      braced(1, "left") &&
        braced(1, "right") &&
        !vclose(
          read({ type: "place", name: "aboveKnee", side: "left" }, 1)
            .position,
          read({ type: "place", name: "aboveKnee", side: "left" }).position,
          1e-3,
        ),
    );
    TestValidator.predicate(
      `${name}: the place frames are right-handed`,
      [leftHead, rightHead, upper, lower].every((frame) =>
        vclose(
          AutoMovieEngineVector3.cross(axis(frame, X), axis(frame, Y)),
          axis(frame, Z),
          1e-9,
        ),
      ),
    );

    // 6. Order independence.
    const names = ["aboveKnee", "chinOnFists", "behindHead"] as const;
    const first: string[] = names.map((place) =>
      JSON.stringify(read({ type: "place", name: place, side: "left" }, 1)),
    );
    const reversed: string[] = [...names]
      .reverse()
      .map((place) =>
        JSON.stringify(
          read({ type: "place", name: place, side: "left" }, 1),
        ),
      )
      .reverse();
    TestValidator.equals(
      `${name}: reads do not depend on order`,
      reversed,
      first,
    );

    // 5. Refusals.
    for (const [target, axisName, value] of [
      [{ type: "place", name: "behindHead" }, "target.side", "behindHead"],
      [{ type: "place", name: "chinOnFists" }, "target.side", "chinOnFists"],
      [{ type: "place", name: "aboveKnee" }, "target.side", "aboveKnee"],
      [
        { type: "place", name: "aboveKnee", side: "left", limb: "leg" },
        "target.limb",
        "leg",
      ],
    ] as const) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        read(target),
      );
      TestValidator.equals(
        `${name}: ${target.name} refuses ${axisName}`,
        {
          kind: refusal?.kind,
          axis: refusal?.axis,
          value: refusal?.value,
          feasible: refusal?.feasible,
        },
        { kind: "parameter", axis: axisName, value, feasible: null },
      );
    }
  }
}

/** Measure the farthest flat-hand collider from the palm along the laid direction. */
function flatHandReach(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  direction: IAutoMovieVector3,
  fingers: IAutoMovieVector3,
  palm: IAutoMovieVector3,
): number {
  const { body, entry } = context;
  const phases = AutoMovieMotionHumanPhases.of(context, { approach: 1 });
  const flat = AutoMovieMotionHumanHand.shape(context, {
    phases,
    side,
    shape: "flat",
    start: "start",
  });
  const flattened = AutoMovieMotionHumanEvaluator.prepareRead(body, {
    ...flat,
    end: phases.end,
    interrupts: {},
  })(phases.time("contact"), [], undefined, entry.posture);
  const pose: IAutoMoviePose = AutoMovieMotionHumanPose.prepareResolve(context)(
    {
      ...entry.posture,
      joints: flattened.joints,
    },
  );
  const bones = body.poseResolution.resolveMap(pose);
  const wrist = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const point = AutoMovieMotionHumanHandFrame.prepareOf(body, side, "palm", "flat")(
    bones,
  ).point;
  const explicit = (axis: IAutoMovieVector3): IAutoMovieMotionHumanHandExplicitDirection => ({
    type: "explicit",
    explicit: {
      out: side === "left" ? axis.x : -axis.x,
      up: axis.y,
      forward: axis.z,
    },
    source: "provisional: flat hand on the behind-head place",
  });
  const laid: IAutoMovieQuaternion = AutoMovieMotionHumanHand.facing({
    side,
    facing: { fingers: explicit(fingers), palm: explicit(palm) },
  });
  const posedDirection: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    wrist.worldRotation,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(laid),
      direction,
    ),
  );
  const hand = new Set<AutoMovieHumanoidBone>([`${side}Hand`]);
  for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"] as const)
    for (const bone of AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`))
      hand.add(bone);
  let farthest: number = -Infinity;
  for (const segment of body.colliders.segments) {
    const bone = segment.bone as AutoMovieHumanoidBone;
    if (!hand.has(bone)) continue;
    const { worldPosition, worldRotation } = bones[AutoMovieEngineBoneIndex[bone]]!;
    const frame = AutoMovieEngineRigidTransform.prepareCompose({
      position: worldPosition,
      rotation: worldRotation,
    })({ position: segment.offset, rotation: segment.rotation });
    for (const shape of segment.shapes)
      farthest = Math.max(farthest, AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape)(frame, posedDirection)[1]);
  }
  return farthest - AutoMovieEngineVector3.dot(point, posedDirection);
}
