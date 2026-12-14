import type {
  IAutoMovieChannel,
  IAutoMovieConstraintError,
} from "@automovie/interface";

/** Reject a non-scalar output channel for a driven driver. */
export function drivenOutputFinding(
  output: IAutoMovieChannel,
  path: string,
): IAutoMovieConstraintError | null {
  const reason: string | null = output.kind === "node"
    ? output.path === "weights"
      ? null
      : `driven driver output must be a scalar channel, but addressed node "${output.node}" ${output.path}; a width-1 write into a TRS channel would NaN-poison the composed world matrices`
    : output.valueType === "scalar"
      ? null
      : `driven driver output must be a scalar channel, but pointer "${output.pointer}" has valueType "${output.valueType}"`;
  return reason === null
    ? null
    : {
        domain: "constraint",
        kind: "type",
        severity: "error",
        path,
        value: output,
        expected: "An output channel carrying one scalar.",
        reason,
        fix: "Wire the driver to scalar weights or a scalar pointer.",
      };
}
