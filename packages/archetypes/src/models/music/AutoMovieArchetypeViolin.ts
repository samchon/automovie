import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createViolinArchetype } from "../../internal/instrument-construction/createViolinArchetype";
import type { AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";

/** Public operations for Auto Movie Archetype Violin. */
export namespace AutoMovieArchetypeViolin {
  /**
   * A violin with four bowed-string contacts and a neck grasp.
   *
   * The violin lies on its back with the neck along +X and string1, the
   * highest, on its +Z edge. The bow is made separately with
   * `AutoMovieArchetypeInstrument.createViolinBow`.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeViolin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeViolin.Affordance,
    AutoMovieArchetypeInstrument.Dimension
  > {
    return createViolinArchetype(params, seed);
  }

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "bodyLength"
    | "bridgeHeight"
    | "bridgeSpacing"
    | "fingerboard"
    | "lowerBout"
    | "mass"
    | "neck"
    | "neckThickness"
    | "nutSpacing"
    | "rib"
    | "scale"
    | "upperBout"
    | "waist";

  /**
   * The affordance ids. The violin lies on its back with its neck toward `+X`:
   *
   * - `neck`: the neck from the body to the nut, a bar the left hand grips in a
   *   power grip across the neck's thickness, framed at its middle with `+Y` up
   *   and `+X` toward the nut; its flat fingerboard makes the grasp repeat
   *   after half a turn.
   * - `string1` to `string4`: each string from the nut, at the neck's thickness
   *   above the top, to the bridge, at the bridge's height. Each is a bar
   *   framed at its middle with `+Y` up and `+X` along it toward the nut.
   *   `string1` is the E on the `+Z` edge, on the `-Z` edge of a left-handed
   *   violin, and the strings are spaced as the luthiers' table gives at the
   *   nut and the bridge.
   */
  export type Affordance = "neck" | `string${number}`;

  /** Authored sizes in metres and mass in kilograms. */
  export type IParams = Partial<Record<Dimension, number>> & { mass: number } & {
    location: IAutoMovieCompilerLocation;
    id?: string;

    /**
     * The player it is strung for. A left-handed one has its highest string
     * on the `-Z` edge; right-handed when absent.
     */
    handed?: "right" | "left";

    scroll: number;
  };
}
