import type { IAutoMovieHumanBodyAnatomy } from "../body/IAutoMovieHumanBodyAnatomy";

/** Sites without a prediction in the body survey. */
type StatedMeasure =
  | "breastBaseWidth"
  | "breastFoldHeight"
  | "breastProjection"
  | "breastUpperFullness"
  | "breastSag"
  | "trapeziusSlope"
  | "deltoidHeight"
  | "glutealFoldLength"
  | "highHipCircumference"
  | "acrossBackShoulderWidth"
  | "forearmBreadth"
  | "forearmDepth"
  | "rectusAbdominisThickness"
  | "abdominalSubcutaneousFatThickness";

/**
 * Body measures supplied or derived by `AutoMovieHumanBodyAnatomy.resolve`,
 * in world millimetres, degrees and percent. Sites outside the survey remain absent
 * unless observed, even where the drawing estimates their shape.
 *
 * A piece reads its measures here rather than from the public input, so the
 * input can change shape while every reader keeps one record.
 */
export type IAutoMovieHumanBodyMeasures =
  & Required<Omit<IAutoMovieHumanBodyAnatomy, StatedMeasure>>
  & Pick<IAutoMovieHumanBodyAnatomy, StatedMeasure>;
