import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSledgehammerData } from "../internal/hand-tool-geometry/AutoMovieArchetypeSledgehammerData";

import { createSledgehammerArchetype } from "../internal/hand-tool-geometry/createSledgehammerArchetype";

/** Constructs the sledgehammer archetype from its recipe. */
export namespace AutoMovieArchetypeSledgehammer {
  /**
   * A sledgehammer or a pickaxe: a heavy head on a long handle, swung in two
   * hands. As the forest axe's, its head lies at the origin with the handle up
   * `+Y`; `face` is the striking face toward `+Z` (a pick's point), and `shaft`
   * the handle the two hands hold, the lead hand sliding along it.
   *
   * @param params Scene identity, the kind and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The tool with its contacts.
   */
  export function create(
    params: AutoMovieArchetypeSledgehammer.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSledgehammer.Affordance,
    AutoMovieArchetypeSledgehammer.Dimension
  > {
    return createSledgehammerArchetype(params, seed);
  }

  /* The sledgehammer's kinds, dimensions and contacts. */
  /**
   * The kinds:
   *
   * - `sledgehammer`: a blunt sledgehammer with a flat face.
   * - `pickaxe`: a pickaxe whose point strikes.
   */
  export type Kind = "sledgehammer" | "pickaxe";

  /**
   * The affordance ids. The tool stands on its head with the handle up `+Y`:
   *
   * - `face`: the striking face at the head's `+Z` end, 4 cm up: a sledgehammer's
   *   flat face, 8 cm across, half the head's length (`head`) from the handle,
   *   or a pickaxe's point, 2 cm across, 0.28 m out. Its `+Y` points out along
   *   `+Z` and its `+X` up.
   * - `shaft`: the handle above the 8 cm head, a bar both hands hold in a
   *   two-hand grip round its 36 mm, the lead hand sliding along it. Its frame
   *   sits on the axis at the handle's middle, with `+X` up the handle and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /** The overall length, the head's length, the head's mass and the whole mass. */
  export type Dimension = "length" | "head" | "headMass" | "mass";

  /** Scene identity, the kind and fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;

    /** The kind; a sledgehammer when absent. */
    kind?: Kind;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    head: "m",
    headMass: "kg",
    mass: "kg",
  };

  /** Staged bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      0.8,
      0.95,
      AutoMovieArchetypeSledgehammerData.STAGED,
      true,
    ),
    head: AutoMovieArchetypeBand.metres(
      0.16,
      0.22,
      AutoMovieArchetypeSledgehammerData.STAGED,
      true,
    ),
    headMass: AutoMovieArchetypeBand.of(
      "kg",
      2.5,
      4.5,
      AutoMovieArchetypeSledgehammerData.STAGED,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3.5,
      5.5,
      AutoMovieArchetypeSledgehammerData.STAGED,
      true,
    ),
  };
}
