import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { ILimberPartInput } from "../../internal/templates/limber/ILimberPartInput";
import { declareLimberPart } from "../../internal/templates/limber/declareLimberPart";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** An artillery limber, after the Ordnance Manual of 1861. */
export namespace AutoMovieArchetypeLimber {
  export type Dimension = AutoMovieArchetypeCart.Dimension;
  export type Affordance = AutoMovieArchetypeCart.Affordance;
  export type IPartParams = ILimberPartInput;

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLimberPart(params);
  }
}
