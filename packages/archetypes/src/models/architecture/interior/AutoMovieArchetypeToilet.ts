import type { AutoMovieArchetypeSanitary } from "./AutoMovieArchetypeSanitary";
import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createToiletArchetype } from "../../../internal/plumbing-fixtures/createToiletArchetype";

/** Public operations for Auto Movie Archetype Toilet. */
export namespace AutoMovieArchetypeToilet {
  /**
   * A wall-backed toilet with a forward-facing seat and a lowering lid.
   *
   * The open lid moves on its existing hinge to the seat. The seat offer keeps
   * the recorded front edge at the drawn height. The fixture is centred on X,
   * with its back at Z = 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeToilet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeToilet.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  > {
    return createToiletArchetype(params, seed);
  }

  /**
   * The affordance ids. The toilet stands against the wall at `Z = 0` and faces
   * `+Z`:
   *
   * - `seat`: the seat ring's front edge at the `seat` height, an unrotated seat
   *   frame facing `+Z`, the toilet's `width` wide and `seatDepth` deep back
   *   from that edge.
   * - `lid`: the lid's hinge at the back of the ring, `seatDepth` behind the
   *   seat's front edge at seat height, its `+Y` axis along `X`. The lid stands
   *   open, upright, at rest, and a travel of up to 90 degrees lowers it
   *   forward onto the ring.
   */
  export type Affordance = "lid" | "seat";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "length"
    | "mass"
    | "seat"
    | "seatDepth"
    | "tankDepth"
    | "tankTop"
    | "tankWidth"
    | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    width: number;
    ring: number;
    lid: number;
    openingWidth: number;
    openingDepth: number;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
