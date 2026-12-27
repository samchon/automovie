import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { IHumanFootFrame } from "../IHumanFootFrame";
import type { IHumanHandMeasures } from "../IHumanHandMeasures";

/** One synchronous preparation from borrowed, immutable author inputs. */
export interface IHumanBodyDefinition {
  readonly params: IAutoMovieHumanParameters;
  readonly measures: IAutoMovieHumanBodyMeasures;
  /** The mass that the measures make likely, kg. */
  readonly mass: number;
  /** Copy one foot in world millimetres: that side's own measures, else the likely ones. */
  readonly foot: (
    side: "left" | "right",
  ) => IHumanFootFrame.IDimensions;
  /** Copy one hand in world millimetres: that side's own measures, else the likely ones. */
  readonly hand: (side: "left" | "right") => IHumanHandMeasures;
  /** Lengths of one arm in world millimetres: that side's own measures, else the likely ones. */
  readonly arm: (
    side: "left" | "right",
  ) => Pick<IAutoMovieHumanBodyMeasures, "upperArmLength" | "forearmLength">;
  /** Lengths of one leg in world millimetres: that side's own measures, else the likely ones. */
  readonly leg: (
    side: "left" | "right",
  ) => Pick<IAutoMovieHumanBodyMeasures, "inseam" | "midpatellaHeight">;
}
