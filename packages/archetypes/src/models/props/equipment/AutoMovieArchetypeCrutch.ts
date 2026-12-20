import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { IAutoMovieModelBand } from "@automovie/interface";

import { CRUTCH_BANDS } from "../../../internal/handheld-accessories/CRUTCH_BANDS";
import { createCrutchArchetype } from "../../../internal/handheld-accessories/createCrutchArchetype";

/** Constructs the crutch archetype from its recipe. */
export namespace AutoMovieArchetypeCrutch {
  /**
   * A single digital forearm crutch with an open half cuff, a handle along `+Z`
   * and a base that stands at the origin. The grip is on the handle's axis and
   * the tip is on the real bottom face with its local `+Y` pointing down.
   *
   * @param params Source and measured support geometry in metres and kilograms.
   * @param seed Stream for an adjustable setting.
   * @returns A support declaration with its grip and floor contacts.
   */
  export function create(
    params: AutoMovieArchetypeCrutch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrutch.Affordance,
    AutoMovieArchetypeCrutch.Dimension
  > {
    return createCrutchArchetype(params, seed);
  }

  /* The crutch's settings and local contacts. */
  /**
   * The affordance ids. The crutch stands on its base at the origin with its
   * handle reaching along `+Z`:
   *
   * - `grip`: the handle at the floor-to-grip `height`, 4.25 in long, a handle
   *   one hand bears on in a power grip round its 1.5 in. Its frame sits at the
   *   handle's middle with `+Y` up and `+X` along `+Z`; any turn about it is
   *   the same grasp.
   * - `tip`: the base's bottom face at the origin, the floor contact, a surface
   *   whose `+Y` points down.
   * - `cuff`: the centre of the forearm opening, with `+Y` up and `+Z`
   *   toward the open side. Its clear radius accounts for the inclined post.
   */
  export type Affordance = "grip" | "tip" | "cuff";

  /** Vertical distance from the floor to the handle axis, in metres. */
  export type Dimension = "height" | "shaft" | "baseHeight" | "baseRadius" | "cuffSection" | "topSetback";

  /** Source and independent measurements. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    height?: number;
    shaft: number;
    baseHeight: number;
    baseRadius: number;
    cuffSection: number;
    topSetback: number;
  }

  /** Manufacturer envelope. */
  export const BANDS: Readonly<Record<"height", IAutoMovieModelBand>> = CRUTCH_BANDS;
}
