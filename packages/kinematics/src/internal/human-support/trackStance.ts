import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitMotion } from "../human-gait/IGaitMotion";
import type { IStanceReference } from "../human-gait/IStanceReference";
import type { IStanceSole } from "../human-gait/IStanceSole";
import type { ITravelPose } from "../human-travel/ITravelPose";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import type { IStanceMeasure } from "./IStanceMeasure";
import { footBend } from "./footBend";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Read a stance reference as the poses and contacts of one action. */
export function trackStance(props: {
  input: Pick<ISupportInput, "bones" | "joints" | "root">;
  measure: IStanceMeasure;
  reference: IStanceReference;
  footfalls: readonly Reader.IFootfall[];

  /** Seconds beside the reference's own at which a derivative breaks. */
  knots: readonly number[];
}): ISupportTrack {
  const { input: { bones, joints, root }, measure, reference, footfalls, knots } = props;
  const turn: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle(UP);
  const toes: Readonly<Record<AutoMovieHumanSide, IAutoMovieJointPose | undefined>> = {
    left: enteredToes("left"), right: enteredToes("right") };
  function enteredToes(side: AutoMovieHumanSide): IAutoMovieJointPose | undefined {
    const bone = `${side}Toes` as const;
    return bones[Index[bone]] ? joints.find((joint: IAutoMovieJointPose): boolean => joint.bone === bone)
      ?? { bone, flexion: 0, abduction: 0, twist: 0 } : undefined;
  }
  function at(second: number, left: boolean): ITravelPose {
    const side: "left" | "right" = left ? "left" : "right";
    const { position, heading, velocity, turning }: IGaitMotion = reference.root(second, side);
    const facing: IAutoMovieQuaternion = turn(heading);
    const soles: Readonly<Record<AutoMovieHumanSide, IStanceSole>> = {
      left: reference.foot("left", second, side), right: reference.foot("right", second, side) };
    function goal(leg: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
      const { ankle, bears, slides, point }: IStanceSole = soles[leg];
      const { thigh, shin } = measure.legs[leg];
      const hip: IAutoMovieVector3 = V.add(position, Q.rotateVector(facing, measure.feet[leg].hip));
      const ahead: IAutoMovieVector3 = V.add(hip, Q.rotateVector(facing, { x: 0, y: 0, z: thigh }));
      return { point: ankle.position, rotation: ankle.rotation, bend: footBend(hip, ankle, thigh, shin, ahead),
        // A foot in the air is only passed near.
        reach: bears ? "exact" : "along", planted: bears && !slides, ...(bears && { contact: point }) };
    }
    return {
      root: { position, rotation: Q.multiply(turn(heading - measure.entry.root.heading), root.rotation) },
      velocity, angularVelocity: V.scale(UP, turning * Q.DEG2RAD),
      joints: (["left", "right"] as const).flatMap((leg: AutoMovieHumanSide): IAutoMovieJointPose[] => {
        const joint: IAutoMovieJointPose | undefined = toes[leg];
        return joint ? [{ ...joint, flexion: (joint.flexion ?? 0) + soles[leg].toes }] : [];
      }),
      limbs: { leftLeg: goal("left"), rightLeg: goal("right") },
    };
  }
  return { contacts: reference.contacts, footfalls, at,
    knots: [...new Set([...reference.keys, ...knots])].sort((a: number, b: number): number => a - b) };
}
