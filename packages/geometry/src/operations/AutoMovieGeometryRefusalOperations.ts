import type { IAutoMovieCompilerRegistry, IAutoMovieResult } from "@automovie/interface";

import { refuseUnwritten } from "../internal/refusal/refuseUnwritten";

/** The common refusals of services in every package. */
export namespace AutoMovieGeometryRefusalOperations {
  /**
   * Refuse a request because the body of its service is not written yet.
   *
   * It states the service and the names of the inputs that it was asked with.
   * The answer is a failure without a value, so nobody takes it for a result.
   * It speaks of this one request: other requests go on.
   *
   * @param service Name of the service as it is registered.
   * @param request The whole request of the refused call.
   */
  export function unwritten(
    service: string,
    request: object,
  ): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<"unsupported">> {
    return refuseUnwritten(service, request);
  }
}
