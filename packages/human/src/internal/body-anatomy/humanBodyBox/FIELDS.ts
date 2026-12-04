import type { IAutoMovieHumanBodyBox } from "@automovie/interface";

export const FIELDS: Readonly<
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
