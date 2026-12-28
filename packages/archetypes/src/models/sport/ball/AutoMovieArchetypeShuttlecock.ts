import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { RACQUET_DRESSES } from "../../../internal/racquet-geometry/RACQUET_DRESSES";
import { SHUTTLECOCK_BANDS } from "../../../internal/racquet-geometry/SHUTTLECOCK_BANDS";
import { SHUTTLECOCK_UNITS } from "../../../internal/racquet-geometry/SHUTTLECOCK_UNITS";
import { createShuttlecockArchetype } from "../../../internal/racquet-geometry/createShuttlecockArchetype";
import { declareShuttlecockPart } from "../../../internal/sport-parts/declareShuttlecockPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a feathered shuttlecock of badminton. */
export namespace AutoMovieArchetypeShuttlecock {
  /** The scene subject and optional fixed values for the drawn dimensions. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<"cork" | "quill" | "vane", string>>>;
    rootWidth: number;
    vaneThickness: number;
    vaneTipWidth: number;
    /** Unique scene subject. */
    id?: string;
  }

  /**
   * Lengths in metres, masses in kilograms.
   *
   * - `corkDiameter`: across the cork; `corkHeight`: from the nose to its flat
   *   top, as much as the diameter when absent.
   * - `featherLength`: from the cork's top to a feather's tip; `skirtDiameter`:
   *   of the circle the tips lie on.
   * - `quillCircle`: diameter of the circle the quills stand on in the cork's
   *   top, 0.8 of the cork's diameter when absent.
   * - `seatDepth`: how deep a quill is set below that top, 0.2 of the diameter
   *   when absent.
   * - `rootWidth`: across a quill at its root.
   * - `vaneLength`: of the barbed part of a feather, back from its tip, 38 mm
   *   when absent; `vaneThickness` and `vaneTipWidth`: of that vane.
   * - `mass`: of the whole; `skirtMass`: of the feathers together, two fifths of
   *   the whole when absent.
   */
  export type Dimension =
    | "corkDiameter"
    | "corkHeight"
    | "featherLength"
    | "skirtDiameter"
    | "quillCircle"
    | "seatDepth"
    | "rootWidth"
    | "vaneLength"
    | "vaneThickness"
    | "vaneTipWidth"
    | "mass"
    | "skirtMass";

  /**
   * The affordance ids:
   *
   * - `grip`: the centre of the cork's round nose, one cork radius up, where one hand
   *   closes round the cork's diameter in a power grip. Its `+Y` points down
   *   along `-Y`, out through the nose, and its `+X` along the model's `+X`;
   *   any turn about the cork is the same grasp.
   * - `face`: the nose's lowest point at the model's origin, the face a racket
   *   meets. Its `+Y` points out of the nose along `-Y` and its `+X` along the
   *   model's `+X`.
   */
  export type Affordance = "grip" | "face";

  /** The units of the values a caller fixes or lets the draw choose. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SHUTTLECOCK_UNITS;

  /** BWF Law 2.2's dimensions and mass limits. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    SHUTTLECOCK_BANDS;

  /**
   * Build a feathered badminton shuttlecock. The rounded cork's nose sits at
   * the model origin and the hollow skirt opens along local +Y from the cork's
   * flat top, each feather a bare quill below and a vane above. The cork
   * supplies both a sized grip and the normal of its leading strike surface.
   *
   * Use `detail: "high"` for the rounded nose of the cork and the tape round it.
   *
   * @param params The scene subject and optional fixed rule dimensions.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeShuttlecock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShuttlecock.Affordance,
    AutoMovieArchetypeShuttlecock.Dimension
  > {
    const { detail, ...cock } = params;
    return dressModel(
      createShuttlecockArchetype(cock, seed),
      detail,
      RACQUET_DRESSES.shuttlecock,
    );
  }

  /** Reference feather vane measurements in metres. */
  export const REFERENCE = {
    rootWidth: 0.0024,
    vaneThickness: 0.0007,
    vaneTipWidth: 0.011,
  } as const;

  /** A shuttlecock as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "skirtMass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly skirtMassKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<"cork" | "quill" | "vane", string>>>;
  }

  /**
   * Declare a badminton shuttlecock as one part with its cork nose at `base`.
   *
   * `grip` is the cork centre and `face` the leading nose, each pointing `-Y`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShuttlecockPart(params);
  }
}
