import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareServiceWrenchPart } from "../../../internal/part-templates/wheel-service/declareServiceWrenchPart";
import { createWheelServiceWrench } from "../../../internal/wheel-service/createWheelServiceWrench";
import type { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

/** Constructs the socket wrench that turns a wheel's fastener. */
export namespace AutoMovieArchetypeLugWrench {
  /**
   * The affordance ids:
   *
   * - `drive`: the bottom of the hexagonal recess, which meets the fastener's
   *   `drive`.
   * - `grip`: the round bar where the hand pulls.
   */
  export type Affordance = AutoMovieArchetypeWheelService.WrenchAffordance;

  /** The wrench's mass and the sizes it has or must fit. */
  export type Dimension = AutoMovieArchetypeWheelService.Dimension;

  /** Source location, mass, optional scene id, sizes and colours. */
  export type IParams = AutoMovieArchetypeWheelService.IParams;

  /**
   * A hexagonal socket on an extension that carries the bar clear of the tyre of
   * the same sizes. The bar rises along +Y while the wrench turns about +X.
   *
   * @param params Source location, mass and optional sizes; the id defaults to
   *   `lugWrench`.
   * @returns The wrench's model declaration.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createWheelServiceWrench(params);
  }

  /** Reference wrench mass in kilograms. */
  export const REFERENCE = { mass: 1.5 } as const;

  /** Sizes, mass and high-detail forms that differ from the reference. */
  export type IPartParams = AutoMovieArchetypeWheelService.IPartParams;

  /** The same wrench as a part, whose port `drive` joins the `drive` of a fastener. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceWrenchPart(params);
  }
}
