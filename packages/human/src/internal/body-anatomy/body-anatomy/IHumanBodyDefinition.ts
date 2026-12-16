import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/** One synchronous preparation from borrowed, immutable author inputs. */
export interface IHumanBodyDefinition {
  readonly params: IAutoMovieHumanParameters;
  readonly measures: IAutoMovieHumanBodyMeasures;
  /** Copy one foot in world millimetres, sharing any bilateral prediction. */
  readonly foot: (side: "left" | "right") => IAutoMovieHumanFootFrame.IDimensions;
}
