import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBoatPart } from "../../../internal/part-templates/water/declareBoatPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { BOAT_MODELS } from "../../../internal/watercraft-geometry/BOAT_MODELS";
import { createBoatArchetype } from "../../../internal/watercraft-geometry/createBoatArchetype";
import type { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** Declares a tandem canoe with two fixed seats. */
export namespace AutoMovieArchetypeCanoe {
  /**
   * Build a tandem canoe with two fixed seats facing the bow.
   *
   * The bow points along local `+Z` and the reference waterline is `Y = 0`.
   * `thwart0` is the bow seat and `thwart1` is the stern seat. The selected
   * hull and layup determine the catalogue dimensions and mass. The seats share
   * the selected height above the hull bottom. The sides rise from the middle to
   * both end posts.
   *
   * @param params The scene id, the hull and its layup, and any size that the hull
   *   does not publish.
   * @param seed Chooses omitted catalogue entries and draws omitted dimensions.
   *   Without a seed, an entry or dimension left free is reported.
   * @returns The canoe and its authored contacts, or the independent findings.
   */
  export function create(
    params: AutoMovieArchetypeCanoe.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCanoe.Affordance,
    AutoMovieArchetypeCanoe.Dimension
  > {
    return createBoatArchetype({ ...params, kind: "canoe" }, seed);
  }

  /**
   * The read canoe hulls, each picked whole: `prospector16`, the Prospector 16,
   * `discovery169`, the Discovery 169, `spiritII`, the Spirit II, and
   * `minnesotaII`, the Minnesota II.
   */
  export type Model = keyof typeof BOAT_MODELS.canoe;

  /**
   * The boats' shared dimensions, documented on
   * `AutoMovieArchetypeBoat.Dimension`. A canoe has its hull's and its seats'.
   */
  export type Dimension = AutoMovieArchetypeBoat.Dimension;

  /**
   * The boats' shared affordance ids, documented on
   * `AutoMovieArchetypeBoat.Affordance`. This producer builds `bow`, `stern`,
   * `inside`, `gunwale`, and the bow and stern seats `thwart0` and `thwart1`.
   */
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  /**
   * The source location, scene id, sizes and catalogue choices. A size the chosen
   * hull publishes is that hull's and reports another.
   */
  export interface IParams extends Pick<
    AutoMovieArchetypeBoat.IParams,
    | "location"
    | "id"
    | "colors"
    | "detail"
    | "length"
    | "beam"
    | "depth"
    | "draft"
    | "endHeight"
    | "seatHeight"
    | "mass"
    | "parallel"
    | "bottomBoard"
    | "plank"
    | "post"
    | "rail"
    | "floorWidth"
    | "floorLength"
    | "floorBoard"
    | "thwartDepth"
    | "seatBoard"
    | "ledge"
    | "bowSeatAhead"
    | "sternSeatAstern"
  > {
    /**
     * Catalogue hull, required without a seed, or `specimen` for a hull whose
     * length, beam, depth, end height and mass its author states.
     */
    model?: Model | "specimen";
    /**
     * Layup available on the selected catalogue hull, required without a seed.
     */
    layup?: AutoMovieArchetypeBoat.Layup;
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>(BOAT_MODELS.canoe),
  } as const;

  /** The read hull and layup of a canoe's part, and its sizes. */
  export interface IPartParams
    extends Omit<AutoMovieArchetypeBoat.ICanoePartParams, "kind" | "oars" | "thwarts"> {}

  /** Declare a tandem canoe that floats at its waterline, with its bow toward local `+Z`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBoatPart({ ...params, kind: "canoe" });
  }
}
