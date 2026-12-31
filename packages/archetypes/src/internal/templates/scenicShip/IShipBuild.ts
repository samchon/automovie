import type { IShipMast } from "./IShipMast";
import type { IShipSailBuild } from "./IShipSailBuild";

export interface IShipBuild {
  readonly stand: { readonly width: number; readonly depth: number };
  readonly aftDeck: { readonly behind: number; readonly width: number; readonly depth: number };
  readonly helm: {
    readonly width: number; readonly tyre: number; readonly rim: number;
    readonly hub: number; readonly hubLength: number; readonly axle: number;
    readonly spoke: number; readonly spokes: number;
  };
  readonly pedestalRise: number;
  readonly rudder: { readonly gap: number; readonly arm: number; readonly arms: readonly number[] };
  readonly steeringOar: { readonly gap: number; readonly blade: number; readonly lowerArm: number; readonly upperArm: number };
  readonly masts: readonly IShipMast[];
  readonly sails: IShipSailBuild;
  readonly benchSupport: { readonly width: number; readonly depth: number };
}
