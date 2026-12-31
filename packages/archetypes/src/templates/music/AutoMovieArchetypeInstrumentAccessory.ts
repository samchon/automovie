import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareInstrumentAccessoryPart } from "../../internal/templates/instrument-accessory/declareInstrumentAccessoryPart";

/** Declares what a player wears or holds beside an instrument. */
export namespace AutoMovieArchetypeInstrumentAccessory {
  /** The strap of a guitar, the neck strap of a saxophone or a plectrum. */
  export type Kind = "guitarStrap" | "saxophoneStrap" | "plectrum";

  /** Places. */
  export type Affordance =
    | "shoulder"
    | "tailEnd"
    | "heelEnd"
    | "neck"
    | "hook"
    | "adjuster"
    | "pick"
    | "pickTip";

  /** Measurements of a guitar strap. */
  export type GuitarStrapDimension = "span" | "drop" | "width" | "thickness" | "mass";

  /** Measurements of a saxophone strap. */
  export type SaxophoneStrapDimension = "neckWidth" | "neckDrop" | "lead" | "cordDiameter" | "hookRadius" | "mass";

  /** Measurements of a plectrum. */
  export type PlectrumDimension = "length" | "width" | "thickness" | "mass";

  /** Every measurement of the accessories. */
  export type Dimension = GuitarStrapDimension | SaxophoneStrapDimension | PlectrumDimension;

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** How the hook and adjuster of a saxophone strap are made. */
  export interface ISaxophoneStrapBuild {
    hookMouth: number;
    hookWire: number;
    adjuster: Readonly<Record<"width" | "height" | "depth", number>>;
  }

  /** A point of a plectrum's edge. */
  export interface IEdgePoint {
    out: number;
    up: number;
  }

  /** The place where a plectrum is pinched. */
  export interface IPick {
    up: number;
    wide: number;
  }

  /** The form of a plectrum and where it is held. */
  export interface IPlectrumBuild {
    outline: readonly IEdgePoint[];
    pick: IPick;
  }

  /** The builds of accessories with custom forms. */
  export interface IBuild {
    saxophoneStrap: ISaxophoneStrapBuild;
    plectrum: IPlectrumBuild;
  }

  /** Default builds. */
  export const BUILD: Readonly<IBuild> = {
    saxophoneStrap: {
      hookMouth: 90,
      hookWire: 0.5,
      adjuster: { width: 3, height: 2.5, depth: 1.5 },
    },
    plectrum: {
      outline: [
        { out: 0.05, up: 0.5 },
        { out: 0.16, up: 0.42 },
        { out: 0.4, up: 0 },
        { out: 0.5, up: -0.25 },
        { out: 0.44, up: -0.41 },
        { out: 0.25, up: -0.5 },
      ],
      pick: { up: -0.25, wide: 0.5 },
    },
  };

  /** Colored parts by kind. */
  export type Colored<K extends Kind = Kind> = {
    guitarStrap: "band";
    saxophoneStrap: "cord" | "adjuster" | "hook";
    plectrum: "plate";
  }[K];

  /** Default colors. */
  export const COLORS: { readonly [K in Kind]: Readonly<Record<Colored<K>, string>> } = {
    guitarStrap: { band: "#3b2a20" },
    saxophoneStrap: { cord: "#1d1f22", adjuster: "#2b2d31", hook: "#b9bec4" },
    plectrum: { plate: "#7a1f2b" },
  };

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    span: "m", drop: "m", width: "m", thickness: "m",
    neckWidth: "m", neckDrop: "m", lead: "m", cordDiameter: "m", hookRadius: "m",
    length: "m", mass: "kg",
  };

  /** Reference layouts. */
  export const REFERENCE: Readonly<{
    guitarStrap: Readonly<Record<GuitarStrapDimension, number>>;
    saxophoneStrap: Readonly<Record<SaxophoneStrapDimension, number>>;
    plectrum: Readonly<Record<PlectrumDimension, number>>;
  }> = {
    guitarStrap: { span: 0.5, drop: 0.45, width: 0.05, thickness: 0.003, mass: 0.12 },
    saxophoneStrap: { neckWidth: 0.16, neckDrop: 0.26, lead: 0.08, cordDiameter: 0.007, hookRadius: 0.009, mass: 0.06 },
    plectrum: { length: 0.03, width: 0.025, thickness: 0.0008, mass: 0.0005 },
  };

  /** Choices. */
  export const CHOICES = { kind: ["guitarStrap", "saxophoneStrap", "plectrum"] as const } as const;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export type IPartParams<Own extends Kind = Kind> = {
    readonly [K in Own]: Readonly<
      Partial<Record<Exclude<keyof (typeof REFERENCE)[K], "mass">, PartMeasure>>
    > & {
      readonly kind: K;
      readonly build?: K extends keyof IBuild ? Readonly<Partial<IBuild[K]>> : never;
      /** Cross-section properties of a yielding strap (guitarStrap or saxophoneStrap); stiff when absent. */
      readonly matter?: K extends "guitarStrap" | "saxophoneStrap" ? IAutoMovieModelLine.IMatter : never;
      readonly kg?: number;
    };
  }[Own];

  /** An accessory as a composable part. */
  export function part(params: IPartParams = { kind: "guitarStrap" }): IAutoMoviePartAssembly {
    return declareInstrumentAccessoryPart(params);
  }
}
