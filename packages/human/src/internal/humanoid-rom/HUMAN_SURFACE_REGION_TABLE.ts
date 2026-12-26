import { HUMAN_SURFACE_REGION_LIST } from "./HUMAN_SURFACE_REGION_LIST";
import type { IHumanoidSurfaceRegion } from "./IHumanoidSurfaceRegion";

export const HUMAN_SURFACE_REGION_TABLE: Readonly<
  Partial<
    Record<
      string,
      IHumanoidSurfaceRegion.IDefinition
    >
  >
> = Object.fromEntries(
  HUMAN_SURFACE_REGION_LIST.map(
    ({
      region,
      definition,
    }: IHumanoidSurfaceRegion): [
      string,
      IHumanoidSurfaceRegion.IDefinition,
    ] => [region, definition],
  ),
);
