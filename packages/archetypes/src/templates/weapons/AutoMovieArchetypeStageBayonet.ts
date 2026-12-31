import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBayonetPart } from "../../internal/templates/weapons/declareBayonetPart";

/** A stage socket bayonet with its slotted socket, blade and places. */
export namespace AutoMovieArchetypeStageBayonet {
  export type Affordance = "mount" | "grip" | "tip";
  export type Dimension = "blade" | "socket" | "bore";
  export type Colored = "socket" | "blade";
  export const COLORS: Readonly<Record<Colored, string>> = { socket: "#55595f", blade: "#9aa1a8" };
  export interface IBuild {
    readonly blade: number; readonly socket: number; readonly crank: number;
    readonly crankHeight: number; readonly width: number; readonly back: number;
    readonly ridge: number; readonly wall: number; readonly gap: number;
    readonly slot: number; readonly slotEnd: number; readonly mass: number;
  }
  export const BUILD: Readonly<IBuild> = {
    blade: 0.43, socket: 0.1, crank: 0.02, crankHeight: 0.02, width: 0.022,
    back: 0.003, ridge: 0.006, wall: 0.0015, gap: 0.0005, slot: 0.006,
    slotEnd: 0.026, mass: 0.12,
  };
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly blade?: PartMeasure;
    readonly socket?: PartMeasure;
    readonly barrelRadius?: PartMeasure;
    readonly crank?: PartMeasure;
    readonly width?: PartMeasure;
    readonly back?: PartMeasure;
    readonly ridge?: PartMeasure;
    readonly slot?: PartMeasure;
    readonly wall?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a socket bayonet standing over its socket with its mounting tube at the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBayonetPart(params);
  }
}
