import { VAULTING_TABLE_BANDS } from "../../internal/templates/vaulting-table/VAULTING_TABLE_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareVaultingTablePart } from "../../internal/templates/vaulting-table/declareVaultingTablePart";

/** The vaulting table or horse a gymnast's hands push off from. */
export namespace AutoMovieArchetypeVaultingTable {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The two classes of vaulting table. */
  export type Kind = "men" | "women";

  /** The free dimensions, metres unless stated. */
  export type Dimension =
    | "height" | "length" | "width" | "baseThickness" | "columnDiameter"
    | "topThickness" | "noseLength" | "noseDrop" | "mass";

  /** The colored parts. */
  export type Colored = "top" | "frame";

  /** Default colors by part. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    top: "#2f5d9e",
    frame: "#55595f",
  };

  /** Each vaulting table dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", length: "m", width: "m", baseThickness: "m", columnDiameter: "m",
    topThickness: "m", noseLength: "m", noseDrop: "m", mass: "kg",
  };

  /** Reference measurements in metres, ratios and kilograms. */
  export const REFERENCE = {
    noseLength: 0.3,
    noseDrop: 0.12,
    frameDensity: 4,
    mass: 80,
    baseThickness: 0.05,
    columnDiameter: 0.12,
    topThickness: 0.25,
  } as const;

  /** The band of each free vaulting table dimension, by kind. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = VAULTING_TABLE_BANDS;

  /** Allowed discrete choice names. */
  export const CHOICES = {
    kind: ["men", "women"] as const,
  } as const;

  /** A vaulting table as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, Measure>>> {
    readonly kind?: Kind;
    readonly massKg?: Measure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a gymnastics vaulting table standing on its base plate at the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareVaultingTablePart(params);
  }
}
