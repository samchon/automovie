import type {
  IAutoMovieHumanLegProximal,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanLegProximalCreate } from "../../internal/leg/leg-proximal/humanLegProximalCreate";

/**
 * An unmeasured proximal leg outline constrained by its actual parent field.
 */
export namespace AutoMovieHumanLegProximal {
  /**
   * Constrain only the unmeasured pole-to-thigh outward source. The canonical
   * parent is level in its actual declared X/Z chart; the child reference and
   * contact must lie on the same unchanged straight femur run. The contact
   * matches a local parent exit, not the parent's global half breadth.
   */
  export function create(
    child: IAutoMovieViewPart,
    thigh: number,
    parent: IAutoMovieHumanLegProximal.IParent,
    outward: 1 | -1,
  ): IAutoMovieHumanLegProximal.IResult {
    return humanLegProximalCreate(child, thigh, parent, outward);
  }
}
