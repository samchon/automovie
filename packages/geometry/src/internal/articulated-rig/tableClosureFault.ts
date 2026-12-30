import type { IAutoMovieRigCouplingTable } from "@automovie/interface";

interface IClosureFault {
  readonly kind: "range";
  readonly segments: readonly (string | number)[];
  readonly value: number;
  readonly expected: string;
  readonly reason: string;
  readonly fix: string;
}

/** Compare the two authored values before any fit or interpolation. */
export function tableClosureFault(
  { closed, rows }: IAutoMovieRigCouplingTable,
  path: readonly (string | number)[],
): IClosureFault | null {
  if (!closed || rows.length < 2) return null;
  const target: number = rows[0]!.follower;
  const end: number = rows[rows.length - 1]!.follower;
  if (end === target) return null;
  return {
    kind: "range",
    segments: [...path, "rows", rows.length - 1, "follower"],
    value: end,
    expected: `The initial follower value ${target}`,
    reason: `The closed table ends at ${end} instead of its initial follower value ${target}.`,
    fix: `Set the last follower value to ${target} or omit closed to allow a different endpoint.`,
  };
}
