import type { IRailDoorway } from "./IRailDoorway";
import type { IRailTruck } from "./IRailTruck";
import type { IRailTruckPlace } from "./IRailTruckPlace";

export interface IRailCarriageBuild {
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly floor: number;
  readonly ceiling: number;
  readonly floorThickness: number;
  readonly wall: number;
  readonly endWall: number;
  readonly threshold: number;
  readonly doorways: { readonly platform: readonly IRailDoorway[]; readonly far: readonly IRailDoorway[] };
  readonly door: {
    readonly leaf: number; readonly height: number; readonly lower: number; readonly cap: number;
    readonly thickness: number; readonly inset: number; readonly liner: number; readonly linerInset: number;
  };
  readonly window: { readonly sill: number; readonly lintel: number; readonly pitch: number; readonly post: number };
  readonly seat: { readonly width: number; readonly depth: number; readonly back: number; readonly backThickness: number; readonly pad: number; readonly pitch: number };
  readonly rows: readonly { readonly station: number; readonly count: number; readonly side?: "platform" | "far" }[];
  readonly pole: { readonly diameter: number; readonly inboard: number; readonly beyondDoor: number };
  readonly overhead: { readonly length: number; readonly height: number };
  readonly trucks: readonly IRailTruckPlace[];
  readonly truck: IRailTruck;
  readonly coupler: { readonly length: number; readonly width: number; readonly height: number; readonly shank: number };
  readonly mass: number;
  readonly glassDensity: number;
}
