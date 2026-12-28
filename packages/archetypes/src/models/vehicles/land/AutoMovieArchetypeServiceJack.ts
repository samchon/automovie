import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareServiceJackPart } from "../../../internal/part-templates/wheel-service/declareServiceJackPart";
import { createWheelServiceJack } from "../../../internal/wheel-service/createWheelServiceJack";
import type { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

/** Constructs the crank-driven rack jack that lifts a hub. */
export namespace AutoMovieArchetypeServiceJack {
  /**
   * The affordance ids:
   *
   * - `turn`: the crank's turn about +Z, degrees, `jackRise` of lift each turn.
   * - `handle`: the crank's round grip, carried by `turn`.
   * - `lift`: the rack's rise, which follows `turn` up to `jackLift`.
   * - `mount`: the top that bears on the hub's `liftMount`.
   */
  export type Affordance = AutoMovieArchetypeWheelService.JackAffordance;

  /** The jack's mass and the sizes it has or must fit. */
  export type Dimension = AutoMovieArchetypeWheelService.Dimension;

  /** Source location, mass, optional scene id, sizes and colours. */
  export type IParams = AutoMovieArchetypeWheelService.IParams;

  /**
   * A base with a square guide, the rack in it and the crank beside it. Lowered,
   * the saddle is as high as the lift point of a hub of the same sizes that
   * stands on the same floor.
   *
   * @param params Source location, mass and optional sizes; the id defaults to
   *   `serviceJack`.
   * @returns The jack's model declaration.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createWheelServiceJack(params);
  }

  /** Reference jack mass in kilograms. */
  export const REFERENCE = { mass: 3 } as const;

  /** Sizes, mass and high-detail forms that differ from the reference. */
  export type IPartParams = AutoMovieArchetypeWheelService.IPartParams;

  /** The same jack as a part, whose `turn` winds its `lift` from its port `base` on the floor. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServiceJackPart(params);
  }
}
