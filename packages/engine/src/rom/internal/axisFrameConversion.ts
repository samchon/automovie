/*
 * The affine clinical mapping `clinical = sign * rig + neutral` shared by the
 * rig and clinical angle readers and the rest-relative constraint. Each
 * conversion keeps the evaluation order its former owners used, so results
 * are bit-identical to theirs.
 */
export namespace axisFrameConversion {
  /*
   * The rig angle of a clinical angle.
   */
  export function clinicalToRig(
    clinical: number,
    neutral: number,
    sign: number,
  ): number {
    return (clinical - neutral) / sign;
  }

  /*
   * The clinical angle of a rig angle.
   */
  export function rigToClinical(
    rig: number,
    sign: number,
    neutral: number,
  ): number {
    return sign * rig + neutral;
  }
}
