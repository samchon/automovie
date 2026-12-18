import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Mapped parent and rest after composing intervening helper nodes. */
export interface IInspectedBoneBasisResult {
  parent: AutoMovieHumanoidBone | null;
  rest: IAutoMovieTransform;

  /** Rotation of the helpers folded into `rest`, or null when none turns. */
  helper: IAutoMovieQuaternion | null;
}
