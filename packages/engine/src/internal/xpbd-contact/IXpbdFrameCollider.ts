import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IXpbdFrameBody } from "./IXpbdFrameBody";

/** A bounded collider and the state of its body that bounds its motion. */
export interface IXpbdFrameCollider {
  readonly body: IXpbdFrameBody;
  bounds(): IAutoMoviePhysicalShapeBounds.IResult;
}
