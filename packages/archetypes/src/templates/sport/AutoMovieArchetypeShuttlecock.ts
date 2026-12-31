import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareShuttlecockPart } from "../../internal/templates/shuttlecock/declareShuttlecockPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";

const SHUTTLECOCK_BWF_SOURCE = {
  type: "web",
  title: "BWF Laws of Badminton, 26 April 2025, 2.2",
  address: "https://badminton.dk/wp-content/uploads/2025/11/Section-4.1-Laws-of-Badminton-26-April-2025-V5.0-1-.pdf",
} as const;

/** A feathered badminton shuttlecock. */
export namespace AutoMovieArchetypeShuttlecock {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The free measurements, metres and kilograms. */
  export type Dimension =
    | "corkDiameter" | "corkHeight" | "featherLength" | "skirtDiameter"
    | "quillCircle" | "seatDepth" | "rootWidth" | "vaneLength"
    | "vaneThickness" | "vaneTipWidth" | "mass" | "skirtMass";

  /** The units of the shuttlecock values a caller fixes or lets the draw choose. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    corkDiameter: "m", corkHeight: "m", featherLength: "m", skirtDiameter: "m",
    quillCircle: "m", seatDepth: "m", rootWidth: "m", vaneLength: "m",
    vaneThickness: "m", vaneTipWidth: "m", mass: "kg", skirtMass: "kg",
  };

  /** BWF Law 2.2's shuttlecock dimensions and mass limits. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {
    corkDiameter: AutoMovieArchetypeDraw.band("m", 0.025, 0.028, SHUTTLECOCK_BWF_SOURCE),
    featherLength: AutoMovieArchetypeDraw.band("m", 0.062, 0.07, SHUTTLECOCK_BWF_SOURCE),
    skirtDiameter: AutoMovieArchetypeDraw.band("m", 0.058, 0.068, SHUTTLECOCK_BWF_SOURCE),
    mass: AutoMovieArchetypeDraw.band("kg", 0.00474, 0.0055, SHUTTLECOCK_BWF_SOURCE),
  };

  /** Reference feather measurements, metres. */
  export const REFERENCE = {
    rootWidth: 0.0024,
    vaneThickness: 0.0007,
    vaneTipWidth: 0.011,
  } as const;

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
