import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareShuttlecockPart } from "../../internal/templates/shuttlecock/declareShuttlecockPart";

/** A feathered badminton shuttlecock. */
export namespace AutoMovieArchetypeShuttlecock {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The free measurements, metres and kilograms. */
  export type Dimension =
    | "corkDiameter" | "corkHeight" | "featherLength" | "skirtDiameter"
    | "quillCircle" | "seatDepth" | "rootWidth" | "vaneLength"
    | "vaneThickness" | "vaneTipWidth" | "mass" | "skirtMass";

  /** A shuttlecock as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "skirtMass">, Measure>>> {
    readonly massKg?: Measure;
    readonly skirtMassKg?: Measure;
    readonly colors?: Readonly<Partial<Record<"cork" | "quill" | "vane", string>>>;
  }

  /** Declare a badminton shuttlecock as one part with its cork nose at `base`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShuttlecockPart(params);
  }
}
