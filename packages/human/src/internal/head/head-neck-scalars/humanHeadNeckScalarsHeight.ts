import type {
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Four C2 height spans through the public named heights in their actual
 * trial clock. Side phase comes from this section's AP-plane construction,
 * not a measured clinical phase or a native quarter boundary. Zero height
 * jets remain an explicit smooth authoring choice.
 *
 * @evidence contracts/common.md#principled-implementation Uses actual trial phase and public named heights to declare four flat-two-jet quintic spans in the original finite clock.
 * @evidence contracts/common.md#clear-and-simple-design This control author performs no root search, source evaluation or geometry preparation; its explicit phase comes from the one trial owner.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Contains no fixed anatomical angle, person selector, copied coordinate, target adjustment or sampled refit.
 * @evidence contracts/common.md#meaningful-documentation States the parameter clock, named heights, authoring jets and distinction from native quarters or measured clinical sites.
 * @evidence contracts/performance.md#efficient-algorithms Copies exactly five scalar knots after open-half phase admission.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work This fixed-size control declaration coordinates no repeated source request or preparation.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns a caller-owned numeric knot array and retains no callback, prepared source or process.
 */
export function humanHeadNeckScalarsHeight(
  input: IAutoMovieHumanHeadNeckCurves.IInputs,
  side: number,
): IAutoMovieViewPart.IOutline {
  if (side <= 0 || side >= Math.PI)
    throw new Error(
      "Neck side height needs a distinct original half-profile phase",
    );
  const phases: readonly number[] = [
    0,
    side,
    Math.PI,
    2 * Math.PI - side,
    2 * Math.PI,
  ];
  return {
    knots: [
      input.base.suprasternaleHeight,
      input.base.sideNeckPointHeight,
      input.base.cervicaleHeight,
      input.base.sideNeckPointHeight,
      input.base.suprasternaleHeight,
    ].map(
      (value: number, i: number): IAutoMovieViewPart.IKnot => ({
        site: [
          "base.front",
          "base.left",
          "base.cervicale",
          "base.right",
          "base.front.close",
        ][i]!,
        station: input.base.girth * (phases[i]! / (2 * Math.PI)),
        value,
        jet: { first: 0, second: 0 },
      }),
    ),
  };
}
