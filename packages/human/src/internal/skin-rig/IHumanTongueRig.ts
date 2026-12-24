import type {
  AutoMovieSkinJoint,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperFloor,
  IAutoMovieHumanTongueMotion,
} from "@automovie/interface";

/** A Human's tongue helpers, their motions, their floor and their weights. */
export interface IHumanTongueRig {
  /** The tongue helpers under `jaw`, each after its parent, `tongueBase` first. */
  helpers: IAutoMovieHelperBone[];

  /** Each tongue pose field's motions of the helpers. */
  motions: IAutoMovieHumanTongueMotion[];

  /** The motions of the helpers by the tongue's channels. */
  expressionJoints: IAutoMovieExpressionJoint[];

  /** The floor of the mouth, which stops every pose of the helpers. */
  floor: IAutoMovieHelperFloor;

  /**
   * The weights a rest point of the tongue carries.
   *
   * @param point The point, metres.
   * @returns Each joint with a positive weight and its weight, unnormalized.
   */
  weigh(point: readonly number[]): Map<AutoMovieSkinJoint, number>;
}
