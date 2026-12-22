import type {
  AutoMovieHumanSide,
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmBones,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanFootBones,
  IAutoMovieHumanHandBones,
  IAutoMovieHumanLegBones,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanLimbRest,
} from "@automovie/interface";

import { humanArmBonesPlace } from "../../arm/arm-bones/humanArmBonesPlace";
import { humanArmLawDirection } from "../../arm/arm-law/humanArmLawDirection";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanFootBonesOf } from "../../foot/foot-bones/humanFootBonesOf";
import { humanHandBonesOf } from "../../hand/hand-bones/humanHandBonesOf";
import { humanHandBonesSided } from "../../hand/hand-bones/humanHandBonesSided";
import { humanLegBonesOf } from "../../leg/leg-bones/humanLegBonesOf";

/**
 * Own one invocation's actual sided numerical rest records, without a whole
 * skeleton.
 */
export function humanLimbRestCreate(
  input: IAutoMovieHumanLimbRest.IInput,
): IAutoMovieHumanLimbRest.IOutput {
  const arms: Map<AutoMovieHumanSide, IAutoMovieHumanLimbRest.IArm> =
    new Map();
  const legs: Map<AutoMovieHumanSide, IAutoMovieHumanLimbRest.ILeg> =
    new Map();
  return {
    arm(side: AutoMovieHumanSide): IAutoMovieHumanLimbRest.IArm {
      const previous: IAutoMovieHumanLimbRest.IArm | undefined =
        arms.get(side);
      if (previous !== undefined) return previous;

      // Place the canonical arm from its direct attachment, then reflect
      // its rest/material data once; no adjoining source supplies a point.
      const { shoulder, glenohumeral } = input.shoulder;
      const projection: number = shoulder[1] - glenohumeral[1];
      const sign: 1 | -1 = side === "left" ? 1 : -1;
      const prior: IAutoMovieHumanArmPrior.IArm =
        HUMAN_ARM_PRIOR_PRIOR.arm;
      const original: IAutoMovieHumanArmBones.IBones =
        humanArmBonesPlace(
          glenohumeral,
          humanArmLawDirection(prior.upper),
          humanArmLawDirection(prior.lower),
          input.arms.upper,
          input.arms.lower,
          projection,
        );
      const hand: IAutoMovieHumanHandBones.IOutput =
        humanHandBonesSided(
          humanHandBonesOf(
            original.wrist,
            input.arms[side],
            input.sex,
            input.arms.scale,
            input.diagnostics,
          ),
          sign,
        );
      function reflect(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
        return [p[0], p[1], sign * p[2]];
      }
      const actual: IAutoMovieHumanLimbRest.IArm = {
        bones: {
          shoulder: reflect(original.shoulder),
          elbow: reflect(original.elbow),
          wrist: reflect(original.wrist),
        },
        hand,
        projection,
      };
      arms.set(side, actual);
      return actual;
    },
    leg(side: AutoMovieHumanSide): IAutoMovieHumanLimbRest.ILeg {
      const previous: IAutoMovieHumanLimbRest.ILeg | undefined =
        legs.get(side);
      if (previous !== undefined) return previous;

      // FootBones owns an ankle at local XZ zero. The leg's explicit
      // nominal ankle placement supplies the sole world translation.
      const foot: IAutoMovieHumanFootBones.IBones =
        humanFootBonesOf(
          input.feet[side],
          side === "left" ? 1 : -1,
          input.sex,
        ).bones;
      const actual: IAutoMovieHumanLimbRest.ILeg = {
        ...leg(
          input.stature,
          input.legs,
          side,
          foot.ankle[1],
          input.hipForward,
        ),
        foot,
      };
      legs.set(side, actual);
      return actual;
    },
  };
}

/**
 * Place one leg from public dimensions and its common frame datum.
 */
function leg(
  stature: number,
  inputs: IAutoMovieHumanLegConstruction.IInputs,
  side: "left" | "right",
  ankleHeight: number,
  hipForward: number | undefined,
): IAutoMovieHumanLimbRest.ILegPlacement {
  const sign: number = side === "left" ? 1 : -1;
  const joints: IAutoMovieHumanLegBones.IBones = humanLegBonesOf({
    stature,
    scale: inputs.scale,
    ankleHeight,
    ...(hipForward === undefined ? {} : { hipForward }),
  });
  function reflect(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [point[0], point[1], sign * point[2]];
  }
  return {
    hip: reflect(joints.hip),
    knee: reflect(joints.knee),
    ankle: reflect(joints.ankle),
    shift: [joints.ankle[0], sign * joints.ankle[2]],
  };
}
