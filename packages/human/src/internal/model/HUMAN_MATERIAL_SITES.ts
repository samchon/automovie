import { HUMAN_SURFACE_REGION_LIST } from "../humanoid-rom/HUMAN_SURFACE_REGION_LIST";
import type { IHumanoidSurfaceRegion } from "../humanoid-rom/IHumanoidSurfaceRegion";
import { DIGITS } from "../humanoid-surfaces/DIGITS";
import type { HumanMaterialSiteSpec } from "./HumanMaterialSiteSpec";

/** Grant, Habes and Steward (1992), 50 mm power-grip handle, radius in metres. */
const GRIP_RADIUS_M: number = 0.025;

/** Every non-plantar material site described as data so resolvers never branch on site names. */
export const HUMAN_MATERIAL_SITES: Readonly<Partial<Record<string, HumanMaterialSiteSpec>>> = (() => {
  const entries: [string, HumanMaterialSiteSpec][] = [
    ["seat", { kind: "seat" }],
    ["back", { kind: "rearMidpoint" }],
    ...HUMAN_SURFACE_REGION_LIST.map(
      (
        { region, definition }: IHumanoidSurfaceRegion,
      ): [string, HumanMaterialSiteSpec] => [
        region,
        { kind: "region", region: definition },
      ],
    ),
  ];
  for (const side of ["Left", "Right"] as const) {
    entries.push(
      [`fist${side}`, { kind: "knuckle" }],
      [`grip${side}`, { kind: "grip", clearance: GRIP_RADIUS_M }],
      [`palm${side}`, { kind: "palm", thumbClearance: false }],
      [`palmBearing${side}`, { kind: "palm", thumbClearance: true }],
    );
    for (const digit of DIGITS) {
      const prefix: string = digit.toLowerCase();
      entries.push(
        [`${prefix}Tip${side}`, { kind: "digit", tip: true }],
        [`${prefix}Pad${side}`, { kind: "digit", tip: false }],
      );
    }
  }
  return Object.fromEntries(entries);
})();
