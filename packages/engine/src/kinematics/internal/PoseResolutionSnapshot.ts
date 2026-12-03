import type {
  AutoMovieHumanoidBone,
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Own-data copies used by prepared FK. These copies do not certify valid axes or
 * clinical maps.
 */
export namespace PoseResolutionSnapshot {
  /*
   * The bones a per-bone table defines, in its own key order.
   */
  export function bones<T>(
    table: Partial<Record<AutoMovieHumanoidBone, T>>,
  ): AutoMovieHumanoidBone[] {
    return (Object.keys(table) as AutoMovieHumanoidBone[]).filter(
      (bone: AutoMovieHumanoidBone): boolean => table[bone] !== undefined,
    );
  }

  /*
   * Copy a clinical basis and its exact optional twist placement.
   */
  export function axes(input: IAutoMovieJointAxes): IAutoMovieJointAxes {
    return {
      flexion: AutoMovieEngineVector3.copy(input.flexion),
      abduction: AutoMovieEngineVector3.copy(input.abduction),
      twist: AutoMovieEngineVector3.copy(input.twist),
      ...(input.twistPlacement === undefined
        ? {}
        : { twistPlacement: input.twistPlacement }),
      ...(input.rotationOrder === undefined
        ? {}
        : { rotationOrder: input.rotationOrder }),
    };
  }

  /*
   * Copy optional affine clinical maps.
   */
  export function frame(input: IAutoMovieRestFrame): IAutoMovieRestFrame {
    return {
      ...(input.flexion === undefined
        ? {}
        : { flexion: axisFrame(input.flexion) }),
      ...(input.abduction === undefined
        ? {}
        : { abduction: axisFrame(input.abduction) }),
      ...(input.twist === undefined ? {} : { twist: axisFrame(input.twist) }),
    };
  }
}

/*
 * Copy one affine clinical map.
 */
function axisFrame(input: IAutoMovieAxisFrame): IAutoMovieAxisFrame {
  return { sign: input.sign, neutral: input.neutral };
}
