import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { SHUTTLECOCK_BANDS } from "../../../internal/racquet-geometry/SHUTTLECOCK_BANDS";
import { SHUTTLECOCK_FEATHERS } from "../../../internal/racquet-geometry/SHUTTLECOCK_FEATHERS";
import { SHUTTLECOCK_UNITS } from "../../../internal/racquet-geometry/SHUTTLECOCK_UNITS";
import { createShuttlecockArchetype } from "../../../internal/racquet-geometry/createShuttlecockArchetype";

/** Canonical producer and authoring contract for Shuttlecock. */
export namespace AutoMovieArchetypeShuttlecock {
  /** The scene subject and optional fixed values for the drawn dimensions. */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "vaneTipHalfChord">, number>
  > {
    location: IAutoMovieCompilerLocation;
    rootWidth: number;
    vaneThickness: number;
    vaneTipWidth: number;
    /** Unique scene subject. */
    id?: string;
  }

  /** Cork, feather, skirt and derived vane dimensions in metres; mass in kg. */
  export type Dimension = "rootWidth" | "vaneThickness" | "vaneTipWidth" | "corkDiameter"
    | "featherLength"
    | "skirtDiameter"
    | "vaneTipHalfChord"
    | "mass";

  /**
   * The affordance ids:
   *
   * - `grip`: the cork's centre, one cork radius above the nose, where one hand
   *   closes round the cork's diameter in a power grip. Its `+Y` points down
   *   along `-Y`, out through the nose, and its `+X` along the model's `+X`;
   *   any turn about the cork is the same grasp.
   * - `strike`: the nose's lowest point at the model's origin, the face a racket
   *   meets. Its `+Y` points out of the nose along `-Y` and its `+X` along the
   *   model's `+X`.
   */
  export type Affordance = "grip" | "strike";

  /** The units of the values a caller fixes or lets the draw choose. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SHUTTLECOCK_UNITS;

  /** BWF Law 2.2.1's count of feathers fixed in the base. */
  export const FEATHERS: number = SHUTTLECOCK_FEATHERS;

  /** BWF Law 2.2's dimensions and mass limits. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    SHUTTLECOCK_BANDS;

  /**
   * Build a feathered badminton shuttlecock. The rounded cork's nose sits at
   * the model origin and the hollow skirt opens along local +Y. The cork
   * supplies both a sized grip and the normal of its leading strike surface.
   *
   * @param params The scene subject and optional fixed rule dimensions.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws omitted dimensions reproducibly inside their bands.
   * @returns The model declaration.

   */
  export function create(
    params: AutoMovieArchetypeShuttlecock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShuttlecock.Affordance,
    AutoMovieArchetypeShuttlecock.Dimension
  > {
    return createShuttlecockArchetype(params, seed);
  }
}
