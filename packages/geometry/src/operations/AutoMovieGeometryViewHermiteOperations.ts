import { create as internalCreate } from "../internal/curve/engineViewHermite/create";
import { derivative as internalDerivative } from "../internal/curve/engineViewHermite/derivative";

/** Shared view hermite operations. */
export namespace AutoMovieGeometryViewHermiteOperations {
  export const create = internalCreate;
  export const derivative = internalDerivative;
}
