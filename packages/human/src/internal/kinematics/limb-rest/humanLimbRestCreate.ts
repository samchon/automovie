import type { AutoMovieHumanSide, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanArmBones } from "../../arm/IHumanArmBones";
import type { IHumanArmPrior } from "../../arm/IHumanArmPrior";
import { humanArmBonesPlace } from "../../arm/arm-bones/humanArmBonesPlace";
import { humanArmLawDirection } from "../../arm/arm-law/humanArmLawDirection";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import type { IHumanFootBones } from "../../foot/IHumanFootBones";
import { humanFootBonesOf } from "../../foot/foot-bones/humanFootBonesOf";
import type { IHumanHandBones } from "../../hand/IHumanHandBones";
import { humanHandBonesOf } from "../../hand/hand-bones/humanHandBonesOf";
import { humanHandBonesSided } from "../../hand/hand-bones/humanHandBonesSided";
import type { IHumanLegBones } from "../../leg/IHumanLegBones";
import { humanLegBonesOf } from "../../leg/leg-bones/humanLegBonesOf";
import type { IHumanLimbRest } from "../IHumanLimbRest";

/**
 * Own one invocation's actual sided numerical rest records, without a whole
 * skeleton.
 */
export function humanLimbRestCreate(
  input: IHumanLimbRest.IInput,
): IHumanLimbRest.IOutput {
  const arms: Map<AutoMovieHumanSide, IHumanLimbRest.IArm> =
    new Map();
  const legs: Map<AutoMovieHumanSide, IHumanLimbRest.ILeg> =
    new Map();
  return {
    arm(side: AutoMovieHumanSide): IHumanLimbRest.IArm {
      const previous: IHumanLimbRest.IArm | undefined =
        arms.get(side);
      if (previous !== undefined) return previous;

      // Place the canonical arm from its direct attachment, then reflect
      // its rest/material data once; no adjoining source supplies a point.
      const { shoulder, glenohumeral } = input.shoulder;
      const projection: number = shoulder[1] - glenohumeral[1];
      const sign: 1 | -1 = side === "left" ? 1 : -1;
      const prior: IHumanArmPrior.IArm =
        HUMAN_ARM_PRIOR_PRIOR.arm;
      const original: IHumanArmBones.IBones =
        humanArmBonesPlace(
          glenohumeral,
          humanArmLawDirection(prior.upper),
          humanArmLawDirection(prior.lower),
          input.arms.upper,
          input.arms.lower,
          projection,
        );
      const hand: IHumanHandBones.IOutput =
        humanHandBonesSided(
          humanHandBonesOf(
            original.wrist,
            input.arms[side],
            input.sex,
          ),
          sign,
        );
      function reflect(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
        return [p[0], p[1], sign * p[2]];
      }
      const actual: IHumanLimbRest.IArm = {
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
    leg(side: AutoMovieHumanSide): IHumanLimbRest.ILeg {
      const previous: IHumanLimbRest.ILeg | undefined =
        legs.get(side);
      if (previous !== undefined) return previous;

      // FootBones owns an ankle at local XZ zero. The leg's explicit
      // nominal ankle placement supplies the sole world translation.
      const foot: IHumanFootBones.IBones =
        humanFootBonesOf(
          input.feet[side],
          side === "left" ? 1 : -1,
          input.sex,
        ).bones;
      const actual: IHumanLimbRest.ILeg = {
        ...leg(
          input.stature,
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
  side: "left" | "right",
  ankleHeight: number,
  hipForward: number | undefined,
): IHumanLimbRest.ILegPlacement {
  const sign: number = side === "left" ? 1 : -1;
  const joints: IHumanLegBones.IBones = humanLegBonesOf({
    stature,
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
