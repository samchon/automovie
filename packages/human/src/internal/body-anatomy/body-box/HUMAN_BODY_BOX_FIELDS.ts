import type { IHumanBodyBox } from "../IHumanBodyBox";

/** Each level's measures, by their `IAutoMovieHumanBodyAnatomy` names. */
export const HUMAN_BODY_BOX_FIELDS: Readonly<
  Record<IHumanBodyBox.Level, IHumanBodyBox.IFields>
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
