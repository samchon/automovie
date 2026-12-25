import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import type { IVesselInputs } from "../../../internal/container-geometry/IVesselInputs";
import { VESSEL_BUILDS } from "../../../internal/container-geometry/VESSEL_BUILDS";
import { VESSEL_COLORS } from "../../../internal/container-geometry/VESSEL_COLORS";
import { VESSEL_MODELS } from "../../../internal/container-geometry/VESSEL_MODELS";
import { VESSEL_UNITS } from "../../../internal/container-geometry/VESSEL_UNITS";
import { createDishArchetype } from "../../../internal/container-geometry/createDishArchetype";

/** Constructs a notched glass ashtray with a supported inner floor. */
export namespace AutoMovieArchetypeAshtray {
  /**
   * Build an open glass ashtray resting at model Y zero.
   *
   * The `edge` and supported `inside` face `+Y`. The `body` pinches across floor
   * thickness from below, toward `-Y`. A cigarette lies in a notch of the rim.
   *
   * @param params Optional scene ID, a complete glass ashtray model or a
   *   specimen's own sizes, and build. The default ID is `ashtray`.
   * @param seed Numeric seed for an omitted model. Without it an omitted model
   *   is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeAshtray.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAshtray.Affordance,
    AutoMovieArchetypeAshtray.Dimension
  > {
    return createDishArchetype("ashtray", params, seed);
  }

  /** Recorded glass ashtray labels `nachtmann` and `harris`. */
  export type Model = keyof typeof VESSEL_MODELS.ashtray;

  /**
   * Recorded outside span and rim height in metres, and model mass in
   * kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /**
   * Upward `edge` and supported `inside`, the downward precision `body` grip and
   * the bottoms of the rim's notches from `rest-0`, whose `+X` leads outward.
   */
  export type Affordance = "body" | "inside" | "edge" | `rest-${number}`;

  /** Optional scene ID, a glass model or a specimen's sizes, and build. */
  export interface IParams extends Omit<
    IVesselInputs.IKindParams<"ashtray">,
    "kind" | "model" | "lid"
  > {
    /** Selects `nachtmann` or `harris`. A published one needs it without a seed. */
    model?: Model;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(VESSEL_MODELS.ashtray),
  } as const;

  /** What an ashtray is made to, metres unless stated. */
  export type IBuild = IVesselInputs.IAshtrayBuild;

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = VESSEL_BUILDS.ashtray;

  /** The color where the author states none, as `#rrggbb`. */
  export const COLORS: Readonly<IVesselInputs.IColors["ashtray"]> = VESSEL_COLORS.ashtray;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    VESSEL_UNITS;

  /**
   * The recorded sizes and masses.
   *
   * @see https://www.galaxus.de/en/s14/product/nachtmann-cigar-cuba-ashtrays-10169053
   * @see https://www.centrepointstores.com/sa/en/buy-harris-glass-ashtray/p/163634992
   */
  export const MODELS: Readonly<Record<Model, IVesselInputs.Figures>> =
    VESSEL_MODELS.ashtray;
}
