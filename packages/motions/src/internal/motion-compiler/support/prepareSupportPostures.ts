import { AutoMovieCoreMath, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { turnHumanPosture } from "../../body-kinematics/turnHumanPosture";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { FORWARD } from "../../reference-frames/FORWARD";
import { UP } from "../../reference-frames/UP";
import { humanFrameHeading } from "../../reference-frames/humanFrameHeading";
import { prepareExternalHumanFrame } from "../../reference-frames/prepareExternalHumanFrame";
import { settleHumanNumber } from "../../seeded-variation/settleHumanNumber";
import type { ISupportKeyPosture } from "./ISupportKeyPosture";
import type { ISupportShape } from "./ISupportShape";
import type { SupportJointAngles } from "./SupportJointAngles";
import { isLyingTurn } from "./isLyingTurn";
import { mirrorSupportShape } from "./mirrorSupportShape";
import { settleSupportJoints } from "./settleSupportJoints";

/**
 * Read the postures a support's keys ask for, in clock order.
 *
 * A key states a body's tilt, turn and some joints. The legs and the trunk carry
 * the body, so an angle the key leaves out there starts from the performer's own
 * standing and the supports bend it; the arms and the head keep the entered one.
 * Turns add to the heading the action is entered on. A body that lies at one key
 * and lies over on its other face at the next keeps the direction of its head,
 * so its heading reverses, and the keys after it count from the new heading.
 *
 * @param context The performer, its skill and its entry.
 * @param preferred The entry posture with every displayed joint written out.
 * @returns The reader of one key, which must be asked in increasing time. Its
 *   `heading` is the absolute heading a seat gives a key without a `facing`.
 */
export function prepareSupportPostures(
  context: IAutoMovieMotionHumanActionContext,
  preferred: IAutoMovieMotionHumanPosture,
): (
  key: Pick<
    IAutoMovieMotionHumanBase.ISupportKey,
    "posture" | "mirrored" | "facing"
  >,
  axis: string,
  time: number,
  heading?: number,
) => IAutoMovieResult<ISettledSupportPosture, IAutoMovieMotionError, null> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const entered: ReturnType<typeof turnHumanPosture> =
    turnHumanPosture(preferred);
  let shaped:
    | ReturnType<typeof prepareExerciseKeyFrom>
    | undefined;
  // The head's direction on the floor at the last lying posture, degrees.
  let head: number | undefined = isLyingTurn(entered.rotation)
    ? headOf(entered.rotation)
    : undefined;
  let base: number =
    head === undefined || preferred.rotation === undefined
      ? preferred.yaw
      : // Laid by a whole-body turn, whose heading the yaw no longer tells: a
        // body on its back faces away from its head and one on its face toward it.
        AutoMovieCoreQuaternion.rotateVector(entered.rotation, FORWARD).y >= 0
        ? head + 180
        : head;

  return (key, axis, time, heading) => {
    const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
    const warnings: IAutoMovieMotionError[] = [];
    let facing: number | undefined = heading;
    if (key.facing !== undefined) {
      const frame: ReturnType<
        ReturnType<typeof prepareExternalHumanFrame>["at"]
      > = prepareExternalHumanFrame(context, key.facing).at(time);
      if (!frame.success) return frame;
      warnings.push(...(frame.warnings ?? []));
      facing = humanFrameHeading(frame.value.rotation);
    }
    if (key.posture === "entered") {
      const posture: IAutoMovieMotionHumanPosture =
        key.mirrored === true ? mirrored(preferred) : preferred;
      return {
        success: true,
        ...(warnings.length === 0 ? {} : { warnings }),
        value: {
          posture:
            facing === undefined ? posture : { ...posture, yaw: near(facing) },
          stated: new Set(BODY_BONES),
          uses,
        },
      };
    }
    const stated: ReturnType<typeof settleShape> = settleShape(
      key.posture,
      `${axis}.posture`,
    );
    if (!stated.success) return stated;
    uses.push(...stated.value.uses);
    const shape: ISupportShape =
      key.mirrored === true
        ? mirrorSupportShape(stated.value.shape)
        : stated.value.shape;
    const tip: IAutoMovieQuaternion = humanPostureHeading({
      yaw: base + shape.yaw,
      pitch: shape.pitch,
      roll: shape.roll,
    });
    const lying: boolean = isLyingTurn(tip);
    if (facing !== undefined) base = near(facing) - shape.yaw;
    else if (lying && head !== undefined)
      base += AutoMovieCoreMath.shortestDegrees(head - headOf(tip));
    const posture: IAutoMovieMotionHumanPosture = {
      ...withoutTurn(preferred),
      root: {
        ...entered.position,
        y:
          (preferred.rotation === undefined ? preferred.root.y : 0) +
          shape.lift * body.measure.stature,
      },
      yaw: base + shape.yaw,
      pitch: shape.pitch,
      roll: shape.roll,
      joints: jointsOf(shape.joints),
    };
    head = lying ? headOf(humanPostureHeading(posture)) : undefined;
    return {
      success: true,
      ...(warnings.length === 0 ? {} : { warnings }),
      value: {
        posture,
        stated: new Set(Object.keys(shape.joints) as AutoMovieHumanoidBone[]),
        ...(shape.upright === undefined ? {} : { upright: shape.upright }),
        ...(shape.within === undefined ? {} : { within: shape.within }),
        uses,
      },
    };
  };

  /** The turn equivalent to a heading that lies nearest the body's own. */
  function near(yaw: number): number {
    return base + AutoMovieCoreMath.shortestDegrees(yaw - base);
  }

  /** Fill the angles a shape leaves out. */
  function jointsOf(
    stated: SupportJointAngles,
  ): IAutoMovieMotionHumanPosture["joints"] {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...preferred.joints,
    };
    for (const bone of BODY_BONES)
      joints[bone] = body.relaxed[bone] ?? [0, 0, 0];
    for (const [name, angles] of Object.entries(stated)) {
      const bone: AutoMovieHumanoidBone = name as AutoMovieHumanoidBone;
      const free: readonly [number, number, number] = joints[bone] ?? [0, 0, 0];
      joints[bone] = [
        angles[0] ?? free[0],
        angles[1] ?? free[1],
        angles[2] ?? free[2],
      ];
    }
    return joints;
  }

  /** Read one of the forms a key states its shape in. */
  function settleShape(
    posture:
      | IAutoMovieMotionHumanExerciseKey.IKey
      | IAutoMovieMotionHumanExerciseKey.IShape
      | IAutoMovieMotionHumanPose.IBodyShape,
    axis: string,
  ): IAutoMovieResult<
    {
      shape: ISupportShape;
      uses: readonly IAutoMovieMotionHumanVariation.IUse[];
    },
    IAutoMovieMotionError,
    null
  > {
    if (!("joints" in posture)) {
      shaped ??= prepareExerciseKeyFrom(body);
      return {
        success: true,
        value: {
          shape: shaped(
            posture.trunk ?? {},
            posture.both ?? {},
            posture.left,
            posture.right,
          ),
          uses: [],
        },
      };
    }
    const errors: IAutoMovieMotionError[] = [];
    const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
    const bodyShape: IAutoMovieMotionHumanPose.IBodyShape = posture;
    const read = (
      name: "pitch" | "roll" | "yaw" | "within",
    ): number | undefined => {
      const stated: IAutoMovieMotionHumanPose.IBodyShape[typeof name] =
        bodyShape[name];
      if (stated === undefined) return undefined;
      const settled: ReturnType<typeof settleHumanNumber> = settleHumanNumber(
        context,
        `${axis}.${name}`,
        stated,
      );
      if (!settled.success) {
        errors.push(...settled.errors);
        return undefined;
      }
      uses.push(...settled.value.uses);
      return settled.value.value;
    };
    const joints: ReturnType<typeof settleSupportJoints> = settleSupportJoints(
      context,
      `${axis}.joints`,
      posture.joints,
    );
    if (joints.success) uses.push(...joints.value.uses);
    else errors.push(...joints.errors);
    const shape: Omit<ISupportShape, "joints"> = {
      pitch: read("pitch") ?? 0,
      roll: read("roll") ?? 0,
      yaw: read("yaw") ?? 0,
      lift: "lift" in posture ? posture.lift : 0,
      upright: bodyShape.upright,
      within: read("within"),
    };
    return errors.length === 0 && joints.success
      ? {
          success: true,
          value: { shape: { ...shape, joints: joints.value.joints }, uses },
        }
      : { success: false, value: null, errors };
  }
}

/** A key's posture with the quantities it was settled from. */
interface ISettledSupportPosture extends Omit<ISupportKeyPosture, "mirrored"> {
  /** What the plan reports. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/** The head's direction along the floor, degrees about +Y. */
function headOf(rotation: IAutoMovieQuaternion): number {
  const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    UP,
  );
  return (Math.atan2(up.x, up.z) * 180) / Math.PI;
}

/** Drop the whole-body turn, whose effect a key restates. */
function withoutTurn(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const { rotation: _rotation, ...rest }: IAutoMovieMotionHumanPosture =
    posture;
  return rest;
}

/** The entered posture reflected through the body's midplane. */
function mirrored(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const { joints, roll } = mirrorSupportShape({
    pitch: posture.pitch,
    roll: posture.roll,
    yaw: 0,
    lift: 0,
    joints: posture.joints,
  });
  return {
    ...posture,
    roll,
    joints: joints as IAutoMovieMotionHumanPosture["joints"],
  };
}

/** The bones through which a supported body carries its weight. */
const BODY_BONES: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "upperChest",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "leftToes",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightToes",
];
