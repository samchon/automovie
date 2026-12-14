import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import type { ArmFitInput } from "../arm-pose-planning/ArmFitInput";

/**
 * Immutable root-local snapshot of a posture's limb-fit inputs for SE(3)-invariant
 * knot deduplication in `trajectoryLimbSwivelsSwivels`.
 */
export type SwivelFitSnapshot =
  | {
      readonly kind: "fallback";
      readonly raw: ArmFitInput;
    }
  | {
      readonly kind: "local";
      readonly compression: number | undefined;
      readonly jointKeys: readonly string[];
      readonly jointValues: Float64Array;
      readonly limbs: readonly (
        | {
            readonly on: AutoMovieHumanoidBone | undefined;
            readonly planted: boolean | undefined;
            readonly reach: IAutoMovieHumanLimbGoal["reach"];
            readonly elbow: IAutoMovieHumanLimbGoal["elbow"];
            readonly bendPlaced: boolean | undefined;
            readonly touch: boolean | undefined;
            readonly clearance: number | undefined;
            readonly restsOwn: readonly AutoMovieHumanoidBone[] | undefined;
            readonly px: number;
            readonly py: number;
            readonly pz: number;
            readonly bx: number;
            readonly by: number;
            readonly bz: number;
            readonly hasRotation: boolean;
            readonly rx: number;
            readonly ry: number;
            readonly rz: number;
            readonly rw: number;
            readonly hasContact: boolean;
            readonly cx: number;
            readonly cy: number;
            readonly cz: number;
          }
        | undefined
      )[];
    };
