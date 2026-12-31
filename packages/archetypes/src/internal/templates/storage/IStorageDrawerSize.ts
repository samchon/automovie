import type { StorageMeasure } from "./StorageMeasure";

export interface IStorageDrawerSize
  extends Readonly<
    Record<
      | "width"
      | "leaf"
      | "wall"
      | "reveal"
      | "boxRoom"
      | "rearGap"
      | "travel"
      | "slideSpace"
      | "slideHeight"
      | "slideMember"
      | "slideLength"
      | "pullLength"
      | "pullDiameter"
      | "pullClearance",
      StorageMeasure
    >
  > {}
