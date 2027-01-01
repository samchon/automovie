import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCurlBar } from "../../../../templates/gym/AutoMovieArchetypeCurlBar";
import { BAR_SLEEVE_UNITS } from "./BAR_SLEEVE_UNITS";

/** The unit of each dimension of a curl bar. */
export const CURL_BAR_UNITS: Readonly<
  Record<AutoMovieArchetypeCurlBar.Dimension, AutoMovieModelUnit>
> = {
  ...BAR_SLEEVE_UNITS,
  diameter: "m",
  mass: "kg",
  middle: "m",
  inner: "m",
  outer: "m",
  camber: "m",
};
