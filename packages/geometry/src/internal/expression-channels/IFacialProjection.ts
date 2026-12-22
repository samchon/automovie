import type {
  AutoMovieFacialControlChannel,
  IAutoMovieBlendshapeChannel,
} from "@automovie/interface";

/** The channels a face can play, and those it can neither play nor stand in for. */
export interface IFacialProjection {
  channels: IAutoMovieBlendshapeChannel[];
  unmapped: AutoMovieFacialControlChannel[];
}
