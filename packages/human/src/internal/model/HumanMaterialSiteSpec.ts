import type { IHumanoidSurfaceRegion } from "../humanoid-rom/IHumanoidSurfaceRegion";

/** Data-driven geometric rule for resolving a material contact site on its carrier mesh. */
export type HumanMaterialSiteSpec =
  | { readonly kind: "seat" }
  | { readonly kind: "knuckle" }
  | { readonly kind: "rearMidpoint" }
  | { readonly kind: "grip"; readonly clearance: number }
  | { readonly kind: "palm"; readonly thumbClearance: boolean }
  | { readonly kind: "region"; readonly region: IHumanoidSurfaceRegion.IDefinition }
  | { readonly kind: "digit"; readonly tip: boolean };
