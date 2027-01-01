import type { AutoMovieArchetypeBox } from "../../../../templates/props/AutoMovieArchetypeBox";

export const BOX_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeBox.IParams, "width" | "height" | "depth" | "mass">
> = {
  width: 0.43,
  height: 0.33,
  depth: 0.36,
  mass: 0.6,
};
