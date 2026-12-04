import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";
import { InstrumentBuild } from "../internal/instrument-construction/InstrumentBuild";
import { StringedConstruction } from "../internal/stringed-instruments/StringedConstruction";

/** Public operations for Auto Movie Archetype Guitar. */
export namespace AutoMovieArchetypeGuitar {
  /**
   * A steel-string guitar with numbered fret and string contacts.
   *
   * The guitar lies on its back with the neck along +X, the body to -X and
   * string1 on its -Z edge. The neck and body contacts support fretting and
   * strumming.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed The seed for free dimensions. The band midpoints apply without
   *   a seed.
   * @returns The model with its named contacts in its local frame.
   * @throws {AutoMovieArchetypeRefusal} When a supplied dimension or choice
   *   cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypeGuitar.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeGuitar.Affordance,
    AutoMovieArchetypeGuitar.Dimension
  > {
    return InstrumentBuild.create<AutoMovieArchetypeGuitar.Affordance>(
      "guitar",
      "guitar",
      params,
      seed,
      StringedConstruction.guitar,
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "bodyDepth"
    | "bodyLength"
    | "bodyWidth"
    | "mass"
    | "nut"
    | "saddle"
    | "scale";

  /**
   * The affordance ids. The guitar lies on its back with its neck toward `+X`,
   * and every contact lies in the soundboard's plane, the body's depth above
   * the floor, with `+Y` up:
   *
   * - `body`: the soundboard between the neck's joint and the saddle, where the
   *   strumming hand meets the strings; it runs that length along `X` and the
   *   saddle's string span along `Z`.
   * - `neck`: the neck from the body's joint to the nut, a bar the fretting hand
   *   grips in a power grip along its whole length, `+X` toward the nut; its
   *   flat fingerboard makes the grasp repeat after half a turn.
   * - `fret1` to `fret20`: where a fingertip stops the strings behind each fret,
   *   midway between it and the fret before it (the nut for `fret1`), each a
   *   bar across the fingerboard's width with `+X` along `+Z`. The frets stand
   *   at equal-temperament distances from the nut.
   * - `string1` to `string6`: each string from the nut to the saddle, a bar
   *   framed at its middle with `+X` along it toward the nut. `string1` is the
   *   high E on the `-Z` edge; the outer strings span the nut's width at the
   *   nut and the saddle's at the saddle.
   */
  export type Affordance =
    | "body"
    | "neck"
    | `fret${number}`
    | `string${number}`;

  /** The identifier and dimension overrides for this instrument. */
  export type IParams = Pick<
    AutoMovieArchetypeInstrument.IParams,
    | "id"
    | "scale"
    | "nut"
    | "saddle"
    | "bodyLength"
    | "bodyWidth"
    | "bodyDepth"
    | "mass"
  >;
}
