import type { AutoMovieArchetypeEasel } from "../../../../templates/props/AutoMovieArchetypeEasel";

export const EASEL_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeEasel.ISize, "width" | "height" | "centre" | "mass">
> = {
  width: 0.5,
  height: 0.6,
  centre: 1.35,
  mass: 6,
};
