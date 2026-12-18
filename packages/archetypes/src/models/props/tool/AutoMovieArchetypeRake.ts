import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { RAKE_BANDS } from "../../../internal/hand-tool-geometry/RAKE_BANDS";
import { RAKE_UNITS } from "../../../internal/hand-tool-geometry/RAKE_UNITS";
import { createRakeArchetype } from "../../../internal/hand-tool-geometry/createRakeArchetype";

/** Constructs the rake archetype from its recipe. */
export namespace AutoMovieArchetypeRake {
  /**
   * A garden rake or a hoe: a crosswise head on a long handle, pulled along the
   * ground in two hands. It stands on the origin on its tines (a hoe on its
   * blade's lower edge, its head 7 cm up) with the handle up `+Y` and the tines
   * toward `+Z`; `face` is the line of the tine tips facing `+Z`, and `shaft`
   * the handle the two hands hold.
   *
   * @param params Scene identity, the kind and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeRake.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeRake.Affordance,
    AutoMovieArchetypeRake.Dimension
  > {
    return createRakeArchetype(params, seed);
  }

  /* The rake's kinds, dimensions and contacts. */
  /**
   * The kinds:
   *
   * - `rake`: a garden rake with tines.
   * - `hoe`: a hoe with a blade.
   */
  export type Kind = "rake" | "hoe";

  /**
   * The affordance ids. The tool stands on its tines or blade with the handle
   * up `+Y` and the tines toward `+Z`:
   *
   * - `face`: the line of the tine tips (a hoe's blade edge), 9.5 cm out along
   *   `+Z`, the working face pulled through the ground. Its `+Y` points out
   *   along `+Z`, its `+X` up, and it is the head's `width` across.
   * - `shaft`: the handle above the 3 cm head, a bar both hands hold in a
   *   two-hand grip round its 28 mm. Its frame sits on the axis at the handle's
   *   middle, with `+X` up the handle and `+Y` toward `-Z`; any turn about it
   *   is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /** The overall length, the head's width and the mass. */
  export type Dimension = "length" | "width" | "mass";

  /** Scene identity, the kind and fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;

    /** The kind; a rake when absent. */
    kind?: Kind;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RAKE_UNITS;

  /** Staged bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    RAKE_BANDS;
}
