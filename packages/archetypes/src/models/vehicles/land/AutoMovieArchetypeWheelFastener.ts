import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareServiceFastenerPart } from "../../../internal/part-templates/wheel-service/declareServiceFastenerPart";
import { createWheelServiceFastener } from "../../../internal/wheel-service/createWheelServiceFastener";
import type { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

/** Constructs the central fastener that clamps a wheel to its hub. */
export namespace AutoMovieArchetypeWheelFastener {
  /**
   * The affordance ids:
   *
   * - `mount`: the clamping face, which meets the hub's `fastenerMount`.
   * - `turn`: the turn about the axle, degrees.
   * - `drive`: the hex's outer face, turning with it.
   */
  export type Affordance = AutoMovieArchetypeWheelService.FastenerAffordance;

  /** The fastener's mass and the sizes it has or must fit. */
  export type Dimension = AutoMovieArchetypeWheelService.Dimension;

  /** Source location, mass, optional scene id, sizes and colours. */
  export type IParams = AutoMovieArchetypeWheelService.IParams;

  /**
   * A stem, a clamping flange and a hexagonal head along +X from the origin.
   *
   * @param params Source location, mass and optional sizes; the id defaults to
   *   `wheelFastener`.
   * @returns The fastener's model declaration.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createWheelServiceFastener(params);
  }

  /** Reference fastener mass in kilograms. */
  export const REFERENCE = { mass: 0.25 } as const;

  /** Sizes, mass and high-detail forms that differ from the reference. */
  export type IPartParams = AutoMovieArchetypeWheelService.IPartParams;

  /** The same fastener as a part, whose port `mount` joins the `fastenerMount` of a hub. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceFastenerPart(params);
  }
}
