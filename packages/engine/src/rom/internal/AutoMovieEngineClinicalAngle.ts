import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { axisFrameConversion } from "./axisFrameConversion";

/*
 * Own clinical angle conversion.
 */
export namespace AutoMovieEngineClinicalAngle {
  /*
   * Convert rig degrees to clinical = sign * rig + neutral. Null rest remains
   * null and an absent frame preserves the angle; an invalid supplied
   * sign/neutral throws when used.
   */
  export function toClinicalAngle(
    rig: number | null,
    frame: IAutoMovieAxisFrame | undefined,
  ): number | null {
    if (rig === null) return null;
    if (frame === undefined) return rig;
    return axisFrameConversion.rigToClinical(rig, frame.sign, frame.neutral);
  }
}
