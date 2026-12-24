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
  plinthHeight: "m",
  lidThickness: "m",
  cabinetRecess: "m",
  endRadius: "m",
  readerInset: "m",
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
  bearingHeight: "m",
  mass: "kg",
};
