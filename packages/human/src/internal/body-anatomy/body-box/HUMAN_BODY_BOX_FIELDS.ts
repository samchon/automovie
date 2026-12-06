import type { IAutoMovieHumanBodyBox } from "@automovie/interface";

/** Each level's measures, by their `IAutoMovieHumanBodyAnatomy` names. */
export const HUMAN_BODY_BOX_FIELDS: Readonly<
  Record<IAutoMovieHumanBodyBox.Level, IAutoMovieHumanBodyBox.IFields>
> = {
  chest: {
    breadth: "chestBreadth",
    depth: "chestDepth",
    girth: "chestCircumference",
  },
  waist: {
    breadth: "waistBreadth",
    depth: "waistDepth",
    girth: "waistCircumference",
  },
  hip: {
    breadth: "hipBreadth",
    depth: "buttockDepth",
    girth: "hipCircumference",
  },
};
