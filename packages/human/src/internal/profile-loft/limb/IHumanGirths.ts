import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { HumanBoneBreadth } from "./HumanBoneBreadth";
import type { HumanLimbTape } from "./HumanLimbTape";

/** Measures of one person that the skin reads, in millimetres. Only the skin of the head reads the head's own girth. */
export interface IHumanGirths extends Readonly<Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>>, Readonly<Partial<Pick<IAutoMovieHumanBodyMeasures,
  HumanBoneBreadth | "highHipCircumference" | "sex" | "bodyFatPercentage" | "bustPointWidth" | "waistBreadth" | "waistDepth" | "forearmBreadth" | "forearmDepth" | "chestBreadth" | "chestDepth" | "lordoticAngle" | "kyphoticAngle"
  | "rectusAbdominisThickness" | "abdominalSubcutaneousFatThickness" | "backNeckToWaist" | "waistHeight"
  | "breastBaseWidth" | "breastFoldHeight" | "breastProjection" | "breastUpperFullness" | "breastSag"
  | "trapeziusSlope" | "deltoidHeight" | "glutealFoldLength"
  | "hipBreadth" | "buttockDepth" | "wristSkinBreadth" | "wristDepth" | "thumbBreadth" | "heelBreadth">>> {
  readonly headCircumference?: number;
  /** Breadth of the elbow over the skin, as `broadenHumanElbow` gives it. */
  readonly elbowSkinBreadth?: number;
  /** Estimated tape square to the humerus 50 mm above the epicondyles. */
  readonly proximalElbowGirth?: number;
  /** Breadth of the foot along the line of the metatarsal heads, whose bones the stated breadth has placed. */
  readonly ballBreadth?: number;
  /** Span along the oblique knuckle section whose projection gives the breadth of the hand. */
  readonly knuckleBreadth?: number;
}
