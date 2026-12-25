import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanExtremityDimensions,
} from "@automovie/interface";

/** What one measure of a person is read from, and how. */
export type IHumanMeasure =
  | IHumanMeasure.IJoint
  | IHumanMeasure.ITape
  | IHumanMeasure.IHead
  | IHumanMeasure.IPair
  | IHumanMeasure.IMass;
export namespace IHumanMeasure {
  /** The mean over paths of joints in the standing T pose. */
  export interface IJoint {
    readonly type: "joint";
    readonly paths: readonly (readonly AutoMovieHumanJointName[])[];
    /** Height of the first joint, length of the path, or half of that length. */
    readonly reading: "height" | "length" | "half";
    /** The last joint of a path counts at the far end of its segment. */
    readonly tip?: true;
  }

  /** One dimension of the body. */
  export interface ITape {
    readonly type: "tape";
    readonly field: Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex">;
    readonly reading: Reading;
  }

  /** The girth of the head. */
  export interface IHead {
    readonly type: "head";
    readonly field: "circumference";
    readonly reading: Reading;
  }

  /** The mean of one dimension of both hands or both feet. */
  export type IPair = IHands | IFeet;

  /** A dimension of the hands. */
  export interface IHands {
    readonly type: "pair";
    readonly part: "hands";
    readonly field: keyof NonNullable<IAutoMovieHumanExtremityDimensions["hands"]>["left"];
    readonly reading: Reading;
  }

  /** A dimension of the feet. */
  export interface IFeet {
    readonly type: "pair";
    readonly part: "feet";
    readonly field: keyof NonNullable<IAutoMovieHumanExtremityDimensions["feet"]>["left"];
    readonly reading: Reading;
  }

  /** The stated weight, or the weight that the survey prior gives. */
  export interface IMass {
    readonly type: "mass";
  }

  /**
   * How a dimension in millimetres becomes metres: as it is, as the radius of the
   * circle with this girth, or as the place of the ankle on a foot of this length.
   */
  export type Reading = "length" | "radius" | "ankle";
}
