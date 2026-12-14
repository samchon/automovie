import type { BuildingTarget } from "./BuildingTarget";

export function targetId(target: BuildingTarget): string {
  switch (target.kind) {
    case "space":
      return target.space;
    case "element":
      return target.element;
    case "boundary":
      return target.boundary;
    case "opening":
      return target.opening;
    case "surface":
      return target.surface;
  }
}
