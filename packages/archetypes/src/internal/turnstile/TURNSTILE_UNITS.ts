import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";

/** Metres for every turnstile length and kilograms for its mass. */
export const TURNSTILE_UNITS: Readonly<
  Record<AutoMovieArchetypeTurnstile.Dimension, AutoMovieModelUnit>
> = {
  passageWidth: "m",
  cabinetWidth: "m",
  cabinetHeight: "m",
  cabinetLength: "m",
  readerWidth: "m",
  readerLength: "m",
  readerHeight: "m",
  armHeight: "m",
  hubReach: "m",
  hubDiameter: "m",
  armLength: "m",
  armDiameter: "m",
  leafHeight: "m",
  leafThickness: "m",
  leafClearance: "m",
  leafGap: "m",
  postDiameter: "m",
  mass: "kg",
};
