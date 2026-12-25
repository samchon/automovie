import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createKitchenSinkArchetype } from "../../../internal/plumbing-fixtures/createKitchenSinkArchetype";
import type { AutoMovieArchetypeSanitary } from "./AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";

/** A kitchen sink: a worktop on its cabinet, a bowl hung in it and a mixer tap. */
export namespace AutoMovieArchetypeKitchenSink {
  /**
   * A single bowl flush in a worktop on a cabinet, with a mixer on the deck behind
   * it.
   *
   * It stands on the floor about the origin, its back at `Z = -depth / 2`, as a
   * counter of `AutoMovieArchetypeTable` does, so the two stand side by side. The
   * mixer is the washbasin's, and so is the `stream` with its channel `pouring`.
   *
   * @param params The scene identifier and any dimensions to fix.
   * @param seed Resolves unspecified values.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeKitchenSink.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKitchenSink.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  > {
    return createKitchenSinkArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `edge`: the worktop's front edge, a ledge as long as the worktop with `+Y` up,
   *   where hands rest or a person leans.
   * - `bowl`: the opening of the bowl at the worktop's height, an unrotated surface
   *   frame at its middle, where hands and dishes are washed.
   * - `tap`, `lift`, `mouth`: the mixer's lever turned and lifted and its mouth, as
   *   `AutoMovieArchetypeWashbasin` names them.
   */
  export type Affordance = AutoMovieArchetypeWashbasin.Affordance;

  /** The dimensions of the published bowl, worktop and mixer. */
  export type Published = AutoMovieArchetypeWashbasin.Published | "rim";

  /** The dimensions no sheet gives, which the author always states. */
  export type Authored =
    | Exclude<AutoMovieArchetypeWashbasin.Authored, "rim">
    | "knee"
    | "panel"
    | "worktop";

  /** The dimensions, as `AutoMovieArchetypeSanitary.Dimension` explains them. */
  export type Dimension = Published | Authored | "leverLift" | "leverTurn";

  /** The author's measures and an optional scene identifier. */
  export interface IParams
    extends Partial<Record<Published, number>>, Record<Authored, number> {
    location?: IAutoMovieCompilerLocation;
    /**
     * `published`, when absent, is the sink, the worktop and the mixer of the read
     * sheets. `specimen` is one the author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
    /** The lever's turn to either side, degrees; 50 when absent. */
    leverTurn?: number;
    /** The lever's lift from closed to full flow, degrees; 39 when absent. */
    leverLift?: number;
    /** The water that leaves the spout. Absent, nothing pours. */
    stream?: AutoMovieArchetypeWashbasin.IStream;

    /** What differs from `AutoMovieArchetypeSanitary.COLORS`, as `#rrggbb`. */
    colors?: Readonly<
      Partial<Record<"bowl" | "cabinet" | "fittings" | "lever" | "worktop", string>>
    >;

    /** A unique scene identifier; `sink` when absent. */
    id?: string;
  }
}
