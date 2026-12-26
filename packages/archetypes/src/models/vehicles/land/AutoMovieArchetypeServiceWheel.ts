import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createWheelServiceWheel } from "../../../internal/wheel-service/createWheelServiceWheel";
import type { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

/** Constructs a road wheel that comes off its hub. */
export namespace AutoMovieArchetypeServiceWheel {
  /**
   * The affordance ids:
   *
   * - `mount`: the bore on the axle, which meets the hub's `mount`.
   * - `leftGrip`, `rightGrip`: the outer tyre shoulder on either side, for the
   *   two hands that carry the wheel.
   */
  export type Affordance = AutoMovieArchetypeWheelService.WheelAffordance;

  /** The wheel's mass and the sizes it has or must fit. */
  export type Dimension = AutoMovieArchetypeWheelService.Dimension;

  /** Source location, mass, optional scene id, sizes and colours. */
  export type IParams = AutoMovieArchetypeWheelService.IParams;

  /**
   * A tyre on a rim with a bored seat, upright on the floor under its origin and
   * turning about +X.
   *
   * @param params Source location, mass and optional sizes; the id defaults to
   *   `serviceWheel`.
   * @returns The wheel's model declaration.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createWheelServiceWheel(params);
  }

  /** Reference wheel mass in kilograms. */
  export const REFERENCE = { mass: 18 } as const;
}
