import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AXILLARY_CRUTCH_BANDS } from "../../../internal/handheld-accessories/AXILLARY_CRUTCH_BANDS";
import { AXILLARY_CRUTCH_UNITS } from "../../../internal/handheld-accessories/AXILLARY_CRUTCH_UNITS";
import { createAxillaryCrutchArchetype } from "../../../internal/handheld-accessories/createAxillaryCrutchArchetype";

/** Constructs the axillary crutch archetype from its recipe. */
export namespace AutoMovieArchetypeAxillaryCrutch {
  /**
   * An axillary (underarm) crutch: a shaft from its rubber tip to its underarm
   * pad, with a handgrip across it where the hand bears the body's weight.
   *
   * It stands on its tip at the origin, the pad up `+Y`, and the pad's length
   * and the handgrip along `+Z`, front to back between the side rails as the
   * crutch stands beside its user. `tip` is the floor contact facing down,
   * `grip` the handgrip the hand closes on, and `pad` the underarm pad's top,
   * measured independently of the grip height.
   *
   * @param params Source and measured support geometry in metres and kilograms.
   * @param seed Stream for an adjustable setting.
   * @returns A support declaration with its grip and floor contacts.
   */
  export function create(
    params: AutoMovieArchetypeAxillaryCrutch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAxillaryCrutch.Affordance,
    AutoMovieArchetypeAxillaryCrutch.Dimension
  > {
    return createAxillaryCrutchArchetype(params, seed);
  }

  /**
   * The affordance ids. The crutch stands on its tip at the origin with the pad
   * up `+Y`:
   *
   * - `grip`: the handgrip across the side rails, at the supplied height
   *   above the tip, a handle `gripLength` long that one hand bears the body's
   *   weight on in a power grip. Its frame sits on the handgrip's axis with
   *   `+Y` up and `+X` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the rubber tip at the origin, the floor contact, a surface whose
   *   `+Y` points down.
   * - `pad`: the underarm pad's top at the crutch's `length`, an unrotated
   *   surface frame with `+Y` up, `padDepth` along `X` by `padWidth` along
   *   `Z`, which the side of the chest presses below the armpit.
   */
  export type Affordance = "grip" | "tip" | "pad";

  /** The dimensions the author may fix inside their bands. */
  export type Dimension = "length" | "diameter" | "mass" | "gripLength" | "gripHeight" | "splitHeight" | "railHeight" | "padWidth" | "padHeight" | "padDepth";

  /** Source and independent measurements. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    length?: number;
    diameter: number;
    mass: number;
    gripLength: number;
    gripHeight: number;
    splitHeight: number;
    railHeight: number;
    padWidth: number;
    padHeight: number;
    padDepth: number;
  }

  /** Manufacturer envelope. */
  export const BANDS: Readonly<Record<"length", IAutoMovieModelBand>> = AXILLARY_CRUTCH_BANDS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = AXILLARY_CRUTCH_UNITS;
}
