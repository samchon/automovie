import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHolsterPart } from "../../../internal/templates/weapons/declareHolsterPart";

/** A weapon carrier: belt holster, scabbard, sheath, quiver or cartridge pouch. */
export namespace AutoMovieArchetypeHolster {
  export type Kind = "holster" | "scabbard" | "sheath" | "quiver" | "pouch";
  export const KINDS: readonly Kind[] = ["holster", "scabbard", "sheath", "quiver", "pouch"];
  export interface ISlots { readonly slots: number; }
  export const SLOTS: Readonly<Partial<Record<Kind, ISlots>>> = { quiver: { slots: 12 }, pouch: { slots: 20 } };
  export type Affordance = "belt" | "mouth" | "mount" | "snap" | "strap" | "lid" | `slot${number}`;
  export type Dimension =
    | "length" | "width" | "depth" | "thickness" | "wall" | "throat" | "throatLip"
    | "flapThickness" | "flapOpen" | "loopThickness" | "loopHeight" | "loopWidth" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", depth: "m", thickness: "m", wall: "m", throat: "m",
    throatLip: "m", flapThickness: "m", flapOpen: "degrees", loopThickness: "m",
    loopHeight: "m", loopWidth: "m", mass: "kg",
  };
  export type Ride = "midRide" | "lowRide" | "highRide";
  export const MODELS = {
    holster: { midRide: { ride: 0 }, lowRide: { ride: -0.0381 }, highRide: { ride: 0.0381 } },
  } as const;
  export type ScabbardBlade = "crecy" | "regent" | "knight" | "poitiers" | "sabre" | "katana" | "rapier";
  export type SheathBlade = "dagger" | "knife";
  export type Blade = ScabbardBlade | SheathBlade;
  export const SCABBARD_BLADES: readonly ScabbardBlade[] = ["crecy", "regent", "knight", "poitiers", "sabre", "katana", "rapier"];
  export const SHEATH_BLADES: readonly SheathBlade[] = ["dagger", "knife"];
  export const BLADES = {} as const;
  export const BLADE_BANDS = {} as const;
  export interface IStrap { readonly width: number; readonly height: number; }
  export const STRAP: Readonly<IStrap> = { width: 0.025, height: 0.02 };
  export const BOX_BUILD = {
    belt: 0.12, strap: 0.04, sheet: 0.001,
    tins: { tins: [{ rows: 3 }, { rows: 2 }] },
  } as const;
  export const COLORS = {
    leather: "#4a3324", body: "#4a3324", throat: "#5b4230", lining: "#2c2118",
  } as const;
  export const BANDS = { holster: {}, scabbard: {}, sheath: {}, quiver: {}, pouch: {} } as const;
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = {
    holster: { mass: 0.22 }, scabbard: { mass: 0.45 }, sheath: { mass: 0.1 },
    quiver: { mass: 0.65 }, pouch: { mass: 0.45 },
  } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly model?: string;
    readonly ride?: PartMeasure;
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly wall?: PartMeasure;
    readonly exposed?: PartMeasure;
    readonly loopThickness?: PartMeasure;
    readonly loopHeight?: PartMeasure;
    readonly loopWidth?: PartMeasure;
    readonly strap?: Readonly<Record<string, unknown>>;
    readonly slots?: number;
    readonly kg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<string, string>>>;
    readonly [key: string]: unknown;
  }

  /** Declare a weapon carrier with its belt, opening and numbered slot places. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHolsterPart(params);
  }
}
