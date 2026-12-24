import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createGuitarArchetype } from "../../internal/instrument-construction/createGuitarArchetype";
import type { AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";

/** Public operations for Auto Movie Archetype Guitar. */
export namespace AutoMovieArchetypeGuitar {
  /**
   * A steel-string guitar with numbered fret and string contacts.
   *
   * The guitar lies on its back with the neck along +X, the body to -X and
   * string1, the highest, on its +Z edge. The neck and body contacts support fretting and
   * strumming.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeGuitar.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGuitar.Affordance,
    AutoMovieArchetypeInstrument.Dimension
  > {
    return createGuitarArchetype(params, seed);
  }

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms. The compiler derives the neck reach, fingerboard length
   * and midpoint width, and the start and span of midpoint fret contacts.
   */
  export type Dimension =
    | "bodyDepth"
    | "bodyLength"
    | "bodyWidth"
    | "mass"
    | "neckThickness"
    | "nut"
    | "saddle"
    | "scale"
    | "guitarNeckReach"
    | "guitarFingerboardLength"
    | "guitarFingerboardMidWidth"
    | "guitarFirstFret"
    | "guitarFretStart"
    | "guitarFretSpan";

  /**
   * The affordance ids. The guitar lies on its back with its neck toward `+X`,
   * with `+Y` up. The playing contacts lie on the soundboard plane:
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
   *   high E on the `+Z` edge, the player's right hand's side of the neck seen
   *   from the body; the outer strings span the nut's width at the
   *   nut and the saddle's at the saddle.
   * - `lap`: the `+Z` body face, centred on the rim with its normal toward
   *   the player's thigh when the neck points left and the board faces out.
   * - A left-handed guitar has `string1` and `lap` on the `-Z` side.
   * - `strapTail` and `strapHeel`: strap attachment hooks at the centres of
   *   the `-X` and `+X` body faces, with their normals pointing out of the body.
   */
  export type Affordance =
    | "body"
    | "lap"
    | "neck"
    | "strapTail"
    | "strapHeel"
    | `fret${number}`
    | `string${number}`;

  /** Authored sizes in metres, mass in kilograms and ratios without units. */
  export type IParams = Partial<Record<"scale" | "nut" | "saddle", number>> &
    Record<"bodyLength" | "bodyWidth" | "bodyDepth" | "mass" | "neckThickness", number> & {
    location: IAutoMovieCompilerLocation;
    id?: string;

    /**
     * The player it is strung for. A left-handed one has its highest string
     * and its lap on the `-Z` side; right-handed when absent.
     */
    handed?: "right" | "left";

    head: number;
    headWidthRatio: number;
  };
}
