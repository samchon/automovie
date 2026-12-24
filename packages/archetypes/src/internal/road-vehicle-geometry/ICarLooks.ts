import type { IAutoMovieModelElement } from "@automovie/interface";

/** What each kind of a car's parts looks like and how dense it is. */
export type ICarLooks = Readonly<
  Record<
    "body" | "door" | "glass" | "cloth" | "metal" | "dark" | "grey" | "tyre" | "engine" | "buckle",
    Readonly<Pick<IAutoMovieModelElement, "color" | "density" | "surface">>
  >
>;
