import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createToiletArchetype } from "../../../internal/plumbing-fixtures/createToiletArchetype";
import type { AutoMovieArchetypeSanitary } from "./AutoMovieArchetypeSanitary";

/** A close-coupled toilet against a wall, whose lid and seat ring turn up. */
export namespace AutoMovieArchetypeToilet {
  /**
   * A wall-backed toilet with a hollow bowl, a forward-facing seat ring to lift
   * and a lid to lower.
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
   *   open at rest, and a travel of up to `open` degrees lowers it forward onto
   *   the ring.
   * - `ring`: the seat ring's hinge on the same line. The ring lies on the bowl at
   *   rest, and a travel of up to `open` degrees turns it up against the open lid.
   *   Together with the lid's travel it makes at most that turn. `seat` rides it.
   */
  export type Affordance = "lid" | "ring" | "seat";

  /** The dimensions of the published toilet, which only a specimen states. */
  export type Published =
    | "length"
    | "seat"
    | "seatDepth"
    | "tankDepth"
    | "tankTop"
    | "tankWidth"
    | "wallGap";

  /** The dimensions no sheet gives, which the author always states. */
  export type Authored =
    | "floorDepth"
    | "floorWidth"
    | "footDepth"
    | "footWidth"
    | "lid"
    | "mass"
    | "openingDepth"
    | "openingWidth"
    | "ring"
    | "wellDepth"
    | "width";

  /** The dimensions, as `AutoMovieArchetypeSanitary.Dimension` explains them. */
  export type Dimension = Published | Authored;

  /** The author's measures and an optional scene identifier. */
  export interface IParams
    extends Partial<Record<Published, number>>, Record<Authored, number> {
    location?: IAutoMovieCompilerLocation;
    /**
     * `published`, when absent, is the toilet of the read sheet. `specimen` is
     * one the author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
    /**
     * How far the open lid stands from the ring, degrees; 90, upright, when
     * absent.
     */
    open?: number;
    /** What differs from `AutoMovieArchetypeSanitary.COLORS`, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<"body" | "ring" | "lid", string>>>;

    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
