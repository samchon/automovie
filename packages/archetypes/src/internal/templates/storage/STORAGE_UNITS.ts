import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../../templates/furniture/AutoMovieArchetypeStorage";

/** Metres for extents and drawer travel, degrees for a door's swing. */
export const STORAGE_UNITS: Readonly<
  Record<AutoMovieArchetypeStorage.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  panel: "m",
  leaf: "m",
  plinth: "m",
  legs: "m",
  legWidth: "m",
  shelfHeight: "m",
  pullHeight: "m",
  pullInset: "m",
  pullLength: "m",
  pullDiameter: "m",
  pullClearance: "m",
  swing: "degrees",
  travel: "m",
  slideLength: "m",
  slideSpace: "m",
  slideHeight: "m",
  slideMember: "m",
  wall: "m",
  reveal: "m",
  boxRoom: "m",
  rearGap: "m",
  mass: "kg",
};
