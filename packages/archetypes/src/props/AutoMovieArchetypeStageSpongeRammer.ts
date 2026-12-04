import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { FIELD_IMPLEMENTS } from "./constants/FIELD_IMPLEMENTS";
import { LongImplementDraw } from "../internal/hand-tool-geometry/LongImplementDraw";

/** Public operations for Auto Movie Archetype Stage Sponge Rammer. */
export namespace AutoMovieArchetypeStageSpongeRammer {
  /**
   * Inert sponge-and-rammer prop with visible end markers and a shaft hold.
   *
   * @param params The optional scene ID and any fixed free dimension in metres
   *   or kilograms.
   * @param seed The seed for the recorded recipe. Without a seed, the draw uses
   *   the original defaults.
   * @returns The model with its named contact frames in model space.
   * @throws {AutoMovieArchetypeRefusal} When the model or a fixed parameter
   *   lies outside its admitted recipe.
   */
  export function create(
    params: Pick<
      LongImplementDraw.IParams,
      "id" | "length" | "shaftDiameter" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageSpongeRammer.Affordance,
    AutoMovieArchetypeStageSpongeRammer.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeStageSpongeRammer.Affordance>
    > =
      LongImplementDraw.prepare<AutoMovieArchetypeStageSpongeRammer.Affordance>(
        "spongeRammer",
        params,
        seed,
      );
    FIELD_IMPLEMENTS.build(
      builder,
      "spongeRammer",
      d.length!,
      d.shaftDiameter! / 2,
      d.mass!,
    );
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The implement stands along `+Y` with the rammer head at
   * the origin and the sponge at the top:
   *
   * - `face`, `rammer`: the rammer head's end at the origin, the working face
   *   that drives a charge home, its `+Y` pointing down out of the head. Both
   *   ids name the same place.
   * - `tip`, `sponge`: the sponge's end at the implement's `length`, the face
   *   that swabs the bore, its `+Y` pointing up out of the end. Both ids name
   *   the same place.
   * - `shaft`: the ash staff between the two heads, a bar both hands hold in a
   *   two-hand grip round its 1.5 in, framed at its middle with `+X` up the
   *   staff and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft" | "tip" | "rammer" | "sponge";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass" | "shaftDiameter";
}
