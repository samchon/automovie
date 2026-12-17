import type {
  AutoMovieHumanoidBone,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Mapped parent and rest after composing intervening helper nodes. */
export interface IInspectedBoneBasisResult {
  parent: AutoMovieHumanoidBone | null;
  rest: IAutoMovieTransform;
}
