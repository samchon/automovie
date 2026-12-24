import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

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
export function refuseUnwritten(
  service: string,
  request: object,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<"unsupported">> {
  const given: string[] = Object.keys(request).sort((a, b) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  return {
    success: false,
    value: null,
    errors: [{
      domain: "compiler",
      producer: service,
      kind: "unsupported",
      severity: "error",
      segments: [],
      path: "",
      sources: [],
      iterations: [],
      value: null,
      expected: `The service ${service}`,
      reason: `${service} is not implemented yet.${given.length ? ` It was asked with ${given.join(", ")}.` : ""}`,
      fix: "Remove the request that needs this service, or wait for a version that has it.",
    }],
  };
}
