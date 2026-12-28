import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBoatPart } from "../../../internal/part-templates/water/declareBoatPart";

import { createBoatArchetype } from "../../../internal/watercraft-geometry/createBoatArchetype";
import type { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** Declares a launch rowed by two people on each thwart. */
export namespace AutoMovieArchetypePullingBoat {
  /**
   * Pulling boat.
   *
   * A launch hull with fixed thwarts facing aft, five of them until its author
   * states another count. Two rowers sit side by side on each and pull one oar
   * each, in horned locks that turn, lift and let the blades feather. The
   * waterline origin and bow along +Z define its boarding and crew frame.
   *
   * @param params The scene identity, this hull's sizes and its count of thwarts.
   * @param seed Resolves omitted settings.
   * @returns The pulling boat and its authored contacts, or the independent findings.
   */
  export function create(
    params: AutoMovieArchetypePullingBoat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePullingBoat.Affordance,
    AutoMovieArchetypePullingBoat.Dimension
  > {
    return createBoatArchetype({ ...params, kind: "launch" }, seed);
  }

  /**
   * The boats' shared dimensions, documented on
   * `AutoMovieArchetypeBoat.Dimension`. A pulling boat has its hull's, its
   * thwarts' and its oars'.
   */
  export type Dimension = AutoMovieArchetypeBoat.Dimension;

  /**
   * The boats' shared affordance ids, documented on
   * `AutoMovieArchetypeBoat.Affordance`. This producer builds `bow`, `stern`,
   * `inside`, `gunwale`, the thwarts from `thwart0` on, and for each the two
   * oars' ids with its number behind them, as `leftOarlock0` and `rightGrip0`.
   */
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  /** The model's source location, scene id, sizes and count of thwarts, and whether its oars are fitted. */
  export type IParams = Omit<
    AutoMovieArchetypeBoat.IParams,
    | "kind"
    | "model"
    | "layup"
    | "measurements"
    | "endHeight"
    | "seatHeight"
    | "lockOverSeat"
    | "forwardThwart"
    | "sternThwart"
    | "bowSeatAhead"
    | "sternSeatAstern"
  >;

  /** The sizes of a pulling boat's part, its count of thwarts and whether it has its oars. */
  export interface IPartParams extends Omit<AutoMovieArchetypeBoat.ILaunchPartParams, "kind"> {}

  /** Declare a pulling boat that floats at its waterline, with its bow toward local `+Z`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBoatPart({ ...params, kind: "launch" });
  }
}
