import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { ZERO } from "../internal/reference-frames/ZERO";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: ZERO,
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

const GRIPS: readonly AutoMovieGripKind[] = [
  "power",
  "lateral",
  "hook",
  "precision",
];
/**
 * Keep adjacent digits clear when a prepared grip closes.
 *
 * Scenarios:
 *
 * 1. Both hands of two stored bodies close four grip kinds on a 30 mm box
 *    at the open index tip and a power grip on 24, 32 and 40 mm palm bars.
 * 2. Cross-digit collider distances stay nonnegative within one micrometre.
 * 3. Independently prepared grips on the 32 mm bar agree in angle.
 */
export async function test_motions_authoring_hand_closed(): Promise<void> {
  const barTurn: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const pose = display(POSTURE);
    for (const side of ["left", "right"] as const) {
      const clearance = prepareClearance(body, side);
      const digits: readonly AutoMovieHumanoidBone[] = body.colliders.bones.filter(
        (bone) => DIGIT.exec(bone)?.[1] === side,
      );
      const tip = AutoMovieMotionHumanHandFrame.prepareOfPose(
        body, side, "indexTip",
      )(pose);
      const palm = AutoMovieMotionHumanHandFrame.prepareOfPose(
        body, side, "palm", "flat",
      )(pose);
      const box: IAutoMovieMotionHumanProp = solid(tip.point, IDENTITY, {
        id: "box",
        kind: "box",
        material: "wood",
        halfExtents: { x: 0.015, y: 0.015, z: 0.015 },
        transform: { position: ZERO, rotation: IDENTITY },
      });
      for (const grip of GRIPS) {
        const read = prepareGrip(body, side, grip, box);
        const closed: IAutoMovieMotionHumanPosture = read(CLOSE_TIME);
        TestValidator.predicate(
          `${name} ${side} ${grip} box clearance`,
          clearance(body.colliderBones.map(display(closed))) >= -1e-6,
        );
      }
      for (const radius of [0.012, 0.016, 0.02]) {
        const bar: IAutoMovieMotionHumanProp = solid(
          AutoMovieEngineVector3.addScaled(palm.point, palm.normal, radius),
          barTurn,
          {
            id: "bar",
            kind: "capsule",
            material: "steel",
            radius,
            halfLength: 0.1,
            transform: { position: ZERO, rotation: IDENTITY },
          },
        );
        const read = prepareGrip(body, side, "power", bar);
        const closed: IAutoMovieMotionHumanPosture = read(CLOSE_TIME);
        TestValidator.predicate(
          `${name} ${side} ${radius * 2000} mm bar clearance`,
          clearance(body.colliderBones.map(display(closed))) >= -1e-6,
        );
        if (radius === 0.016) {
          const replay = prepareGrip(body, side, "power", bar);
          const source: IAutoMovieMotionHumanPosture = read(0);
          const again: IAutoMovieMotionHumanPosture = replay(CLOSE_TIME);
          TestValidator.predicate(
            `${name} ${side} closure moves a digit from its source angles`,
            digits.some((bone) =>
              closed.joints[bone]?.some(
                (angle, axis) => !nclose(angle, source.joints[bone]?.[axis] ?? 0, 1e-6),
              ),
            ),
          );
          TestValidator.predicate(
            `${name} ${side} repeated closure angles`,
            digits.every((bone) => {
              const angles = closed.joints[bone];
              const repeated = again.joints[bone];
              return angles === undefined
                ? repeated === undefined
                : repeated !== undefined &&
                    angles.every((angle, axis) =>
                      nclose(angle, repeated[axis]!, 1e-9),
                    );
            }),
          );
        }
      }
    }
  }
}
const CLOSE_TIME: number = 0.6;

const DIGIT: RegExp = /^(left|right)(Thumb|Index|Middle|Ring|Little)/;

/** Prepare the action's closing tracks on a rigid target and read over rest. */
function prepareGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  grip: AutoMovieGripKind,
  target: IAutoMovieMotionHumanProp,
): (t: number) => IAutoMovieMotionHumanPosture {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture: POSTURE, props: [target] },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: { type: "at", time: CLOSE_TIME }, hold: 0.5, release: 0.4 },
  );
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanHand.close(context, {
          phases,
          side,
          grip,
          target: { type: "site", entity: target.subject, site: "face" },
          start: "contact",
          end: "release",
        }),
      ],
    },
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  return (t: number): IAutoMovieMotionHumanPosture =>
    read(t, [], undefined, POSTURE);
}

/** Bind one test solid at its world frame. */
function solid(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  shape: IAutoMoviePhysicalShape,
): IAutoMovieMotionHumanProp {
  return {
    subject: "solid",
    frame: { position, rotation },
    points: {},
    shapes: [shape],
  };
}

/** Bind the neutral collider frames and every cross-digit shape pair. */
function prepareClearance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => number {
  const segments = body.colliders.segments.flatMap((segment) => {
    const match: RegExpExecArray | null = DIGIT.exec(segment.bone);
    if (match?.[1] !== side) return [];
    const index: number = AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone];
    return [
      {
        digit: match[2],
        shapes: segment.shapes,
        frame: (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform => {
          const bone = bones[index]!;
          return {
            position: AutoMovieEngineVector3.add(
              bone.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(
                bone.worldRotation,
                segment.offset,
              ),
            ),
            rotation: AutoMovieEngineQuaternion.multiply(
              bone.worldRotation,
              segment.rotation,
            ),
          };
        },
      },
    ];
  });
  const pairs = segments.flatMap((a, i) =>
    segments.slice(i + 1).flatMap((b, j) =>
      a.digit === b.digit
        ? []
        : a.shapes.flatMap((shapeA) =>
            b.shapes.map((shapeB) => ({
              a: i,
              b: i + 1 + j,
              distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                shapeA,
                shapeB,
              ),
            })),
          ),
    ),
  );
  TestValidator.predicate(
    `${side} has cross-digit collider pairs`,
    pairs.length > 0,
  );
  return (bones: IAutoMovieResolvedBones): number => {
    const frames = segments.map((segment) => segment.frame(bones));
    return pairs.reduce(
      (minimum, pair) =>
        Math.min(minimum, pair.distance(frames[pair.a]!, frames[pair.b]!)),
      Infinity,
    );
  };
}
