import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

/** Refuse a station outside a source parameter's domain. */
export function outsideParameter(
  parameter: IAutoMovieConstructionOutlineParameter,
  station: number,
): Error {
  return new Error(
    parameter.type === "root"
      ? `station ${station} lies past the ${parameter.end} root pole ${parameter.pole}`
      : `station ${station} lies outside the angle parameter [${parameter.bottom}, ${parameter.top}]`,
  );
}
