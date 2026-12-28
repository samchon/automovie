import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareServiceHubPart } from "../../../internal/part-templates/wheel-service/declareServiceHubPart";
import { createWheelServiceHub } from "../../../internal/wheel-service/createWheelServiceHub";
import type { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

/** Constructs the hub that a detachable wheel seats on. */
export namespace AutoMovieArchetypeWheelHub {
  /**
   * The affordance ids:
   *
   * - `spin`: the flange's turn about the axle, degrees, forward positive.
   * - `mount`: the wheel's seat on the flange, +Y out along the axle.
   * - `fastenerMount`: the pilot's outer face, which takes the fastener.
   * - `liftMount`: the carrier's underside, where a jack bears.
   */
  export type Affordance = AutoMovieArchetypeWheelService.HubAffordance;

  /** The hub's mass and the sizes it has or must fit. */
  export type Dimension = AutoMovieArchetypeWheelService.Dimension;

  /** Source location, mass, optional scene id, sizes and colours. */
  export type IParams = AutoMovieArchetypeWheelService.IParams;

  /**
   * A carrier with a turning flange and pilot. The axle lies at the wheel's
   * radius above the origin along +X, and the wheel's seat at X = 0.
   *
   * Hand the same `sizes` to the wheel, fastener, wrench and jack that serve it.
   *
   * @param params Source location, mass and optional sizes; the id defaults to
   *   `wheelHub`.
   * @returns The hub's model declaration.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createWheelServiceHub(params);
  }

  /** Reference hub mass in kilograms. */
  export const REFERENCE = { mass: 12 } as const;

  /** Sizes, mass and high-detail forms that differ from the reference. */
  export type IPartParams = AutoMovieArchetypeWheelService.IPartParams;

  /** The same hub as a part, whose ports `mount` and `fastenerMount` turn with `spin`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceHubPart(params);
  }
}
