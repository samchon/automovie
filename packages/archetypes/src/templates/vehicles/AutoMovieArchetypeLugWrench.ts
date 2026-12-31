import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { heldWrench } from "../../internal/templates/transport/part-templates/wheel-service/heldWrench";
import { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

/** The socket wrench that turns a wheel's fastener. */
export namespace AutoMovieArchetypeLugWrench {
  export type Affordance = AutoMovieArchetypeWheelService.WrenchAffordance;
  export type Dimension = AutoMovieArchetypeWheelService.Dimension;
  export type Colored = AutoMovieArchetypeWheelService.Colored;
  export type IPartParams = AutoMovieArchetypeWheelService.IPartParams;

  /** Reference wrench mass in kilograms. */
  export const REFERENCE = { mass: 1.5 } as const;

  /** The HeldTool preset whose port `drive` joins the `drive` of a fastener. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return heldWrench(params);
  }
}
