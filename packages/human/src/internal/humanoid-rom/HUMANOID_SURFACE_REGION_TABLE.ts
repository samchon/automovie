import { HUMANOID_SURFACE_REGION_LIST } from "./HUMANOID_SURFACE_REGION_LIST";
import type { IHumanoidSurfaceRegion } from "./IHumanoidSurfaceRegion";

export const HUMANOID_SURFACE_REGION_TABLE: Readonly<
  Partial<
    Record<
      string,
      IHumanoidSurfaceRegion.IDefinition
    >
  >
> = Object.fromEntries(
  HUMANOID_SURFACE_REGION_LIST.map(
    ({
      region,
      definition,
    }: IHumanoidSurfaceRegion): [
      string,
      IHumanoidSurfaceRegion.IDefinition,
    ] => [region, definition],
  ),
);
