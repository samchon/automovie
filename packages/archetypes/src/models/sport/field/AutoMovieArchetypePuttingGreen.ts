import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { PUTTING_GREEN_CUP_DEPTH } from "../../../internal/field-and-court/PUTTING_GREEN_CUP_DEPTH";
import { PUTTING_GREEN_CUP_DIAMETER } from "../../../internal/field-and-court/PUTTING_GREEN_CUP_DIAMETER";
import { createPuttingGreenArchetype } from "../../../internal/field-and-court/createPuttingGreenArchetype";

/** Public operations for Auto Movie Archetype Putting Green. */
export namespace AutoMovieArchetypePuttingGreen {
  /**
   * A square putting green with its cup at the centre, the putting surface at Y
   * = 0 and the turf below it.
   *
   * The turf is sixteen convex sectors running from the cup's wall out to the
   * square's edge, so the cup is an open hole a rolling ball can fall into,
   * with a bottom at the rule's depth. `green` is the putting surface and `cup`
   * the hole's centre on it.
   *
   * @param params The model's id.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePuttingGreen.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypePuttingGreen.Affordance, "side"> {
    return createPuttingGreenArchetype(params, seed);
  }

  /** `green`, the putting surface at Y = 0; `cup`, the hole's centre on it. */
  export type Affordance = "green" | "cup";

  /** The hole, metres. */
  export interface IHole {
    /** Its width and its depth to the cup's bottom. */
    diameter: number;
    depth: number;

    /** Thickness of the bottom, and of the turf below it. */
    floor: number;
  }

  /** The author states the green's extent and mass; the rules fix a golf hole. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;

    /** The square's side, metres. */
    side: number;

    /** The turf's whole mass, kilograms. */
    mass: number;

    /** Sizes in place of the rules' hole, as on a miniature course. */
    hole?: Partial<IHole>;

    /** The model's id, unique in a scene; `puttingGreen` when absent. */
    id?: string;
  }

  /** The hole's diameter, metres: Rules of Golf definition of Hole, 4.25 in. */
  export const CUP_DIAMETER: number = PUTTING_GREEN_CUP_DIAMETER;

  /** The hole's depth, metres: Rules of Golf definition of Hole, at least 4 in. */
  export const CUP_DEPTH: number = PUTTING_GREEN_CUP_DEPTH;
}
