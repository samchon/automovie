import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";
import { HUMANOID_SURFACE_REGION_LIST } from "./HUMANOID_SURFACE_REGION_LIST";
import type { IHumanoidSurfaceRegion } from "./IHumanoidSurfaceRegion";

export const HUMANOID_SURFACE_REGION_TABLE: Readonly<
  Partial<
    Record<
      AutoMovieHumanoidRegion,
      IAutoMovieHumanSurfaceRegions.IDefinition
    >
  >
> = Object.fromEntries(
  HUMANOID_SURFACE_REGION_LIST.map(
    ({
      region,
      definition,
    }: IHumanoidSurfaceRegion): [
      string,
      IAutoMovieHumanSurfaceRegions.IDefinition,
    ] => [region, definition],
  ),
);
