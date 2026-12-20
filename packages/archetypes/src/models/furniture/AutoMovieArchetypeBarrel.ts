import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
} from "@automovie/interface";

import { BARREL_BANDS } from "../../internal/furniture-geometry/BARREL_BANDS";
import { BARREL_DRUMS } from "../../internal/furniture-geometry/BARREL_DRUMS";
import { BARREL_UNITS } from "../../internal/furniture-geometry/BARREL_UNITS";
import { createBarrelArchetype } from "../../internal/furniture-geometry/createBarrelArchetype";

/** Constructs an upright empty steel drum or beer keg with two rim grips. */
export namespace AutoMovieArchetypeBarrel {
  /**
   * Build an upright empty barrel with its axis along model `+Y`.
   *
   * The steel drum is 22.5 inches across and its chosen drawing supplies height
   * and mass together. The keg uses measured tare and drawing tolerances.
   *
   * @param params Kind, optional drum model, scene ID and applicable fixed
   *   values. The ID defaults to `barrel`.
   * @param seed Selects a drawing or samples the keg tolerances.
   * @returns A barrel declaration.
   */
  export function create(
    params: AutoMovieArchetypeBarrel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBarrel.Affordance,
    AutoMovieArchetypeBarrel.Dimension
  > {
    return createBarrelArchetype(params, seed);
  }

  /**
   * The kinds of barrel:
   *
   * - `steelDrum`: a 55 gallon steel drum.
   * - `keg`: a 50 litre keg.
   */
  export type Kind = "steelDrum" | "keg";

  /** Barrel kinds accepted by `create`. */
  export const KINDS: readonly Kind[] = ["steelDrum", "keg"];

  /**
   * `left` and `right` lie on the top rim at `+X` and `-X` with outward grip
   * normals. `top` is the upward stacking surface.
   */
  export type Affordance = "left" | "right" | "top";

  /** Outside diameter and height in metres, and empty mass in kilograms. */
  export type Dimension = "diameter" | "height" | "mass";

  /** Metres for diameter and height, kilograms for empty mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BARREL_UNITS;

  /** Pipeline Packaging drawing IDs for the tight-head and open-head drums. */
  export type Drum = "DWG20459" | "DWG20443";

  /**
   * Paired heights and masses from DWG20459 and DWG20443.
   */
  export const DRUMS: Readonly<
    Partial<
      Record<
        Kind,
        Readonly<Record<Drum, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = BARREL_DRUMS;

  /**
   * Barrel kind, optional scene ID, steel drum model and applicable finite
   * dimensions.
   */
  export type IParams = {
    location: IAutoMovieCompilerLocation;
    id?: string;
    diameter?: number;
    height?: number;
  } & (
    | { kind: "steelDrum"; model?: Drum; mass?: number }
    | { kind: "keg"; model?: never; mass: number }
  );

  /**
   * The steel drum's fixed diameter and the keg's diameter and height
   * ranges.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = BARREL_BANDS;
}
