import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { axisFrameConversion } from "./axisFrameConversion";

/*
 * Own rig angle conversion.
 */
export namespace AutoMovieEngineRigAngle {
  /*
   * Convert clinical degrees to rig = (clinical - neutral) / sign. Null rest
   * remains null and an absent frame preserves the angle; an invalid supplied
   * sign/neutral throws when used.
   */
  export function toRigAngle(
    clinical: number | null,
    frame: IAutoMovieAxisFrame | undefined,
  ): number | null {
    if (clinical === null) return null;
    if (frame === undefined) return clinical;
    return axisFrameConversion.clinicalToRig(
      clinical,
      frame.neutral,
      frame.sign,
    );
  }
}
