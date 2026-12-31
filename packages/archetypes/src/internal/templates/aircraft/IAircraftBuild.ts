import type { IAircraftFittings } from "./IAircraftFittings";
import type { IAircraftSurface } from "./IAircraftSurface";

export interface IAircraftBuild {
  readonly propeller: { readonly diameter: number; readonly clearance: number };
  readonly wheelbase: number;
  readonly steer: number;
  readonly skin: number;
  readonly door: { readonly behindStrut: number; readonly width: number; readonly sill: number; readonly header: number; readonly window: number; readonly swing: number };
  readonly seat: { readonly across: number; readonly width: number; readonly depth: number; readonly height: number; readonly back: number; readonly behind: number };
  readonly panel: { readonly ahead: number; readonly height: number };
  readonly yoke: { readonly height: number; readonly width: number; readonly pull: number; readonly push: number; readonly turn: number };
  readonly pedals: { readonly ahead: number; readonly apart: number; readonly travel: number };
  readonly surfaces: {
    readonly gap: number;
    readonly flap: IAircraftSurface & { readonly turn: number };
    readonly aileron: IAircraftSurface & { readonly turn: number };
    readonly elevator: IAircraftSurface & { readonly up: number; readonly down: number };
    readonly rudder: { readonly chord: number; readonly turn: number };
  };
  readonly edge: number;
  readonly fittings: IAircraftFittings;
}
