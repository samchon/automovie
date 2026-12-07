import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieFitDigitDescent,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanPinchJacobian,
} from "../../arm-trajectory/kinematics/prepareHumanPinchJacobian";
import {
  HUMAN_DIGIT_COUPLING,
} from "../../hand-kinematics/HUMAN_DIGIT_COUPLING";
import { HUMAN_PINCH_CONTACT } from "../../hand-kinematics/HUMAN_PINCH_CONTACT";
import type { IHumanPinchSeed } from "../../hand-kinematics/IHumanPinchSeed";
import { humanHandEmblem } from "../../hand-kinematics/humanHandEmblem";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { prepareHumanGripBones } from "../../pickup/prepareHumanGripBones";
import type { IHumanPoseBones } from "../IHumanPoseBones";
import { humanJointTriple } from "../humanJointTriple";
import { preparePoseBones } from "../preparePoseBones";
import { preparePoseHumanJoints } from "../preparePoseHumanJoints";
import { AXES } from "./AXES";
import type { IPads } from "./IPads";
import type { IVariable } from "./IVariable";
import { pad } from "./pad";
import { placeOf } from "./placeOf";
import { prepareOpposed } from "./prepareOpposed";
import { preparePlace } from "./preparePlace";

/**
 * The hand's descent, its own refusals thrown at once.
 */
export function prepareSeed(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (width: number) => IHumanPinchSeed {
  // A working pinch keeps the three idle fingers curled away from the item.
  const closed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "fist",
  );
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const indexBones: readonly AutoMovieHumanoidBone[] = bonesOf("Index");
  const digitBones: readonly AutoMovieHumanoidBone[] = [
    ...bonesOf("Thumb"),
    ...indexBones,
  ];
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...humanHandEmblem(side, "ok"),
    ...Object.fromEntries(
      Object.entries(closed).filter(
        ([bone]): boolean =>
          !digitBones.some((own): boolean => own === bone),
      ),
    ),
  };
  const start: IAutoMoviePose = body.projection(
    preparePoseHumanJoints(body)(joints),
  );
  const others: readonly IAutoMovieJointPose[] = start.joints.filter(
    (joint: IAutoMovieJointPose): boolean =>
      digitBones.every((own): boolean => own !== joint.bone),
  );
  const thumbPad: IAutoMovieHumanoidSurfaces.IFrame = pad(body, side, "thumb");
  const indexPad: IAutoMovieHumanoidSurfaces.IFrame = pad(body, side, "index");
  const thumbPlace = preparePlace(thumbPad);
  const indexPlace = preparePlace(indexPad);
  // Every free axis of every joint of both digits, in the digits' order.
  const constraints: (IAutoMovieJointConstraint | null)[] = digitBones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieJointConstraint | null => {
      const record: IAutoMovieBone | undefined = body.skeleton.bones.find(
        (b: IAutoMovieBone): boolean => b.bone === bone,
      );
      return AutoMovieEngineKinematics.getConstraint(
        bone,
        record?.constraint ?? null,
      );
    },
  );
  const variables: IVariable[] = constraints.flatMap(
    (constraint: IAutoMovieJointConstraint | null, digit: number): IVariable[] =>
      AXES.filter(
        (axis: AutoMovieClinicalAxis): boolean =>
          constraint === null || constraint[axis] !== null,
      ).map((axis: AutoMovieClinicalAxis): IVariable => ({ digit, axis })),
  );
  const digits = digitBones.map(
    (bone: AutoMovieHumanoidBone, digit: number) => ({
      bone,
      flexion: placeOf(variables, digit, "flexion"),
      abduction: placeOf(variables, digit, "abduction"),
      twist: placeOf(variables, digit, "twist"),
    }),
  );
  // The digits' clamped records, in the digits' order.
  function fitted(x: readonly number[]): IAutoMovieJointPose[] {
    return digits.map(
      ({ bone, flexion, abduction, twist }): IAutoMovieJointPose =>
        body.projection.joints({
          bone,
          flexion: x[flexion] ?? null,
          abduction: x[abduction] ?? null,
          twist: x[twist] ?? null,
        }),
    );
  }
  function read(
    list: readonly (IAutoMovieJointPose | undefined)[],
  ): number[] {
    return variables.map(
      ({ digit, axis }: IVariable): number => list[digit]?.[axis] ?? 0,
    );
  }
  function pose(list: readonly IAutoMovieJointPose[]): IAutoMoviePose {
    return { ...start, joints: [...others, ...list] };
  }
  function pads(bones: IAutoMovieResolvedBones): IPads {
    return { thumb: thumbPlace(bones), index: indexPlace(bones) };
  }
  const first: number[] = read(
    digitBones.map((bone): IAutoMovieJointPose | undefined =>
      start.joints.find((joint): boolean => joint.bone === bone),
    ),
  );

  const lever: number = AutoMovieEngineVector3.length(indexPad.point);
  // The index's end joint following its middle joint, as an arc: its digits
  // stand last, after the thumb's.
  const index: number = digitBones.length - indexBones.length;
  const middle: number = placeOf(variables, index + 1, "flexion");
  const end: number = placeOf(variables, index + 2, "flexion");
  function coupled(x: readonly number[]): number[] {
    return [
      ((x[end]! - HUMAN_DIGIT_COUPLING * x[middle]!) * Math.PI * lever) /
        180,
    ];
  }
  const couplingScale: number = (Math.PI * lever) / 180;
  const jacobian: ReturnType<typeof prepareHumanPinchJacobian> =
    prepareHumanPinchJacobian(
      body,
      digitBones,
      constraints,
      variables,
      thumbPad.bone,
      indexPad.bone,
      lever,
      variables.map((_variable: IVariable, i: number): number =>
        i === end
          ? couplingScale
          : i === middle
            ? -HUMAN_DIGIT_COUPLING * couplingScale
            : 0,
      ),
    );
  const frames: IHumanPoseBones = preparePoseBones(body, [
    `${side}Hand`,
    thumbPad.bone,
    indexPad.bone,
    ...(jacobian?.requested ?? []),
  ]);

  // Residual rows are opposition, transverse offset, width, then coupling.
  // Keep the candidate frames available so only an accepted read needs columns.
  function preparePinch(
    width: number,
  ): IAutoMovieFitDigitDescent.IProps["read"] {
    return (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
      const list: IAutoMovieJointPose[] = fitted(x);
      const bones: IAutoMovieResolvedBones = frames(pose(list));
      const at: IPads = pads(bones);
      const opposed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        at.thumb.normal,
        at.index.normal,
      );
      const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        at.thumb.point,
        at.index.point,
      );
      const along: number = AutoMovieEngineVector3.dot(
        between,
        at.index.normal,
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        between,
        at.index.normal,
        -along,
      );
      return {
        primary: [
          opposed.x * lever,
          opposed.y * lever,
          opposed.z * lever,
          across.x,
          across.y,
          across.z,
          along - width,
        ],
        secondary: coupled(x),
        ...(jacobian === undefined
          ? {}
          : {
              jacobianColumns: (): (number[] | undefined)[] =>
                jacobian.read(list, bones, { ...at, between, along }),
            }),
      };
    };
  }
  const wristIndex: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const opposes = prepareOpposed(body, side);
  const descent: Pick<
    IAutoMovieFitDigitDescent.IProps,
    "project" | "step" | "tolerance"
  > = {
    project: (x: readonly number[]): number[] => read(fitted(x)),
    step: AutoMovieEngineRomTolerance,
    // The pads' motion for one resolution step of every variable: the
    // nearest the pinch can be met.
    tolerance: (
      _x: readonly number[],
      J1: readonly (readonly number[])[],
    ): number =>
      variables.reduce(
        (sum: number, _v: IVariable, i: number): number =>
          sum +
          Math.hypot(
            ...J1.map((row: readonly number[]): number => row[i]!),
          ) *
            AutoMovieEngineRomTolerance,
        0,
      ),
  };
  return (width: number): IHumanPinchSeed => {
    const solved: number[] = AutoMovieEngineKinematics.prepareFitDigitDescent(
    variables.length,
    {
      ...descent,
      read: preparePinch(width),
    },
  )(first);

    const result: IAutoMoviePose = pose(fitted(solved));
    const bones: IAutoMovieResolvedBones = frames(result);
    const at: IPads = pads(bones);
    const wrist: IAutoMovieResolvedBone = bones[wristIndex]!;
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      wrist.worldRotation,
    );
    const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      at.thumb.point,
      at.index.point,
    );
    return {
    joints: {
      ...joints,
      ...Object.fromEntries(
        result.joints.map((joint) => [
          joint.bone,
          humanJointTriple(joint),
        ]),
      ),
    },
    contact: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.prepareLerp(at.thumb.point, at.index.point)(0.5),
        wrist.worldPosition,
      ),
    ),
    axis: AutoMovieEngineQuaternion.rotateVector(inverse, at.index.normal),
    met:
      opposes(at, between) &&
      Math.abs(AutoMovieEngineVector3.length(between) - width) <= HUMAN_PINCH_CONTACT,
  };
  };
}
