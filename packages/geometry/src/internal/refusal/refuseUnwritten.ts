import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

/** The refusal of a service whose body is not written yet. */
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
