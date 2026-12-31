import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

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
