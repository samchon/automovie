import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { axisFrameConversion } from "./axisFrameConversion";

/*
 * Own rig angle conversion and its prepared readers.
 */
export namespace AutoMovieEngineRigAngle {
  /*
   * Convert clinical degrees to rig = (clinical - neutral) / sign. Null rest
   * remains null and an absent frame preserves the angle; an invalid supplied
   * sign/neutral throws when used. prepare supplies a lazy operation reader for
   * unchanged frame objects. Null reads admit no frame; the first nonnull read
   * validates and captures the exact neutral/sign used by the original
   * expression. Replacing the frame admits it again, while unchanged identity
   * reuses only those affine scalars.
   */
  export function toRigAngle(
    clinical: number | null,
    frame: IAutoMovieAxisFrame | undefined,
  ): number | null {
    return convert(clinical, frame);
  }

  /*
   * Lazy fixed-frame arithmetic for actual repeated joint composition.
   */

  /*
   * Prepare one lazy converter; construction reads no frame or angle. Null
   * remains null without admission. Each same-identity frame must stay
   * unchanged until replacement or reader release. A replacement runs the
   * original checks, and failed admission never replaces valid metadata.
   */
  export function prepareToRigAngle(): (
    clinical: number | null,
    frame: IAutoMovieAxisFrame | undefined,
  ) => number | null {
    const state: IConversionState = {};
    return (
      clinical: number | null,
      frame: IAutoMovieAxisFrame | undefined,
    ): number | null => convert(clinical, frame, state);
  }

  /*
   * One prepared axis's latest unchanged frame and its actual affine operands.
   */
  interface IConversionState {
    /*
     * Installed only after a successful nonnull read.
     */
    reading?: IConversionStateReading;
  }

  /*
   * The original conversion, optionally reusing one unchanged admitted frame.
   */
  function convert(
    clinical: number | null,
    frame: IAutoMovieAxisFrame | undefined,
    state?: IConversionState,
  ): number | null {
    if (clinical === null) return null;
    const known: IConversionState["reading"] = state?.reading;
    if (known !== undefined && known.frame === frame)
      return frame === undefined
        ? clinical
        : axisFrameConversion.clinicalToRig(
            clinical,
            known.neutral,
            known.sign,
          );
    if (frame === undefined) {
      if (state !== undefined) state.reading = { frame, neutral: 0, sign: 1 };
      return clinical;
    }
    const neutral: number = frame.neutral;
    const sign: number = frame.sign;
    const result: number = axisFrameConversion.clinicalToRig(
      clinical,
      neutral,
      sign,
    );
    if (state !== undefined) state.reading = { frame, neutral, sign };
    return result;
  }

  interface IConversionStateReading {
    /*
     * Borrowed frame identity, including the absent-frame case.
     */
    frame: IAutoMovieAxisFrame | undefined;

    /*
     * Actual neutral read by the original subtraction.
     */
    neutral: number;

    /*
     * Actual sign read after that subtraction.
     */
    sign: number;
  }
}
