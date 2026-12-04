import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSanitary } from "./AutoMovieArchetypeSanitary";
import { SANITARY_BANDS } from "./constants/SANITARY_BANDS";
import { FixtureDraw } from "../internal/mounted-fixtures/FixtureDraw";
import { SanitaryConstruction } from "../internal/plumbing-fixtures/SanitaryConstruction";

/** Public operations for Auto Movie Archetype Washbasin. */
export namespace AutoMovieArchetypeWashbasin {
  /**
   * A wall-backed washbasin with a rim, tap lever and spout contact.
   *
   * The mixer's turn and lift share one lever, the lift riding the turn. The
   * fixture is centred on X, with its back at Z = 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeWashbasin.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWashbasin.Affordance,
    AutoMovieArchetypeWashbasin.Dimension
  > {
    return FixtureDraw.installed<
      AutoMovieArchetypeWashbasin.Affordance,
      AutoMovieArchetypeSanitary.Dimension
    >(
      "sanitary",
      "washbasin",
      FixtureDraw.sanitary,
      SANITARY_BANDS.washbasin,
      SANITARY_BANDS,
      params,
      seed,
      SanitaryConstruction.washbasin,
    );
  }

  /**
   * The affordance ids. The basin stands against the wall at `Z = 0` and faces
   * `+Z`:
   *
   * - `rim`: the basin top's front edge at the `rim` height, a ledge the basin's
   *   `width` long with `+Y` up and `+X` along it, where hands rest or a person
   *   leans.
   * - `bowl`: the opening over the basin at rim height, an unrotated surface
   *   frame at the basin's middle, `bowlWidth` along `X` by `bowlDepth` along
   *   `Z`, where hands wash.
   * - `tap`: the mixer's lever on top of its body on the deck behind the bowl, a
   *   knob a fingertip turns in a precision grip about its vertical `+Y` axis,
   *   50 degrees toward `+X` and as far the other way.
   * - `lift`: the lever's lift about a level axis across it, a hinge whose `+Y`
   *   runs along `-X`, raising the lever up to 39 degrees from closed to full
   *   flow. It rides `tap`, so a turned lever lifts in its turned plane.
   * - `spout`: the mixer's mouth, `tapReach` in front of its body at the outlet
   *   height, a socket whose `+Y` points down where the water leaves.
   */
  export type Affordance = "bowl" | "lift" | "rim" | "spout" | "tap";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "basinDepth"
    | "bowlDepth"
    | "bowlWidth"
    | "depth"
    | "mass"
    | "rim"
    | "tapHeight"
    | "tapOutlet"
    | "tapReach"
    | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
