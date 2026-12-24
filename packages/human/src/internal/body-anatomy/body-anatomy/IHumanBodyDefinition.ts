import type {
  IAutoMovieHumanBodyBox,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/** One synchronous preparation from borrowed, immutable author inputs. */
export interface IHumanBodyDefinition {
  readonly params: IAutoMovieHumanParameters;
  readonly measures: IAutoMovieHumanBodyMeasures;
  /** Sites constrained by at least one supplied caliper or an independent height. */
  readonly sections: Readonly<Record<IAutoMovieHumanBodyBox.Level, boolean>>;
  /** Copy one foot in world millimetres: that side's own measures, else the likely ones. */
  readonly foot: (
    side: "left" | "right",
  ) => IAutoMovieHumanFootFrame.IDimensions;
  /** Copy one hand in world millimetres: that side's own measures, else the likely ones. */
  readonly hand: (side: "left" | "right") => IAutoMovieHumanHandMeasures;
}
