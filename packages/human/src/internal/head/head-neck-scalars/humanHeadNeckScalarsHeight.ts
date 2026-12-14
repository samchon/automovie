import type {
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Four C2 height spans through the public named heights in their actual
 * trial clock. Side phase comes from this section's AP-plane construction,
 * not a measured clinical phase or a native quarter boundary. Zero height
 * jets remain an explicit smooth authoring choice.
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
