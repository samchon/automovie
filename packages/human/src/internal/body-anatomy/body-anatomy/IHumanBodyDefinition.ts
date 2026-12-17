import type {
  IAutoMovieHumanBodyBox,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/** One synchronous preparation from borrowed, immutable author inputs. */
export interface IHumanBodyDefinition {
  readonly params: IAutoMovieHumanParameters;
  readonly measures: IAutoMovieHumanBodyMeasures;
  /** Sites constrained by at least one supplied caliper or an independent height. */
  readonly sections: Readonly<Record<IAutoMovieHumanBodyBox.Level, boolean>>;
  /** Copy one foot in world millimetres, sharing any bilateral prediction. */
  readonly foot: (
    side: "left" | "right",
  ) => IAutoMovieHumanFootFrame.IDimensions;
}
