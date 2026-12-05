import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeShuttlecockData } from "../internal/racquet-geometry/AutoMovieArchetypeShuttlecockData";

import { createShuttlecockArchetype } from "../internal/racquet-geometry/createShuttlecockArchetype";

/** Canonical producer and authoring contract for Shuttlecock. */
export namespace AutoMovieArchetypeShuttlecock {
  /** The scene subject and optional fixed values for the drawn dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Unique scene subject. */
    id?: string;
  }

  /** Cork and feather dimensions in metres, and whole-shuttle mass in kilograms. */
  export type Dimension =
    | "corkDiameter"
    | "featherLength"
    | "skirtDiameter"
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
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    corkDiameter: "m",
    featherLength: "m",
    skirtDiameter: "m",
    mass: "kg",
  };

  /** BWF Law 2.2.1's count of feathers fixed in the base. */
  export const FEATHERS: number = 16;

  /** BWF Law 2.2's dimensions and mass limits. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    corkDiameter: AutoMovieArchetypeBand.metres(
      0.025,
      0.028,
      AutoMovieArchetypeShuttlecockData.BWF,
    ),
    featherLength: AutoMovieArchetypeBand.metres(
      0.062,
      0.07,
      AutoMovieArchetypeShuttlecockData.BWF,
    ),
    skirtDiameter: AutoMovieArchetypeBand.metres(
      0.058,
      0.068,
      AutoMovieArchetypeShuttlecockData.BWF,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.00474,
      0.0055,
      AutoMovieArchetypeShuttlecockData.BWF,
    ),
  };

  /**
   * Build a feathered badminton shuttlecock. The rounded cork's nose sits at
   * the model origin and the hollow skirt opens along local +Y. The cork
   * supplies both a sized grip and the normal of its leading strike surface.
   *
   * @param params The scene subject and optional fixed rule dimensions.
   * @param seed Draws omitted dimensions reproducibly inside their bands.
   * @returns The shuttlecock with rigid cork and separate feather volumes.
   * @throws {AutoMovieArchetypeRefusal} On a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeShuttlecock.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeShuttlecock.Affordance,
    AutoMovieArchetypeShuttlecock.Dimension
  > {
    return createShuttlecockArchetype(params, seed);
  }
}
