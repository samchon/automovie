import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

/**
 * Give what is held between two frames at another size.
 *
 * Distances grow with the part and turns stay. A length between two frames of a body and a share
 * of a range already follow the size of what they name, so they stay as stated.
 *
 * @param factor Size after the change over that before it.
 */
export function scaleHolds(holds: IAutoMovieDirections, factor: number): IAutoMovieDirections {
  if (factor === 1) return holds;
  const { x, y, z } = holds;
  return {
    ...holds,
    ...(x && { x: scaleDirection(x, factor) }),
    ...(y && { y: scaleDirection(y, factor) }),
    ...(z && { z: scaleDirection(z, factor) }),
  };
}

function scaleDirection(direction: IAutoMovieDirection, factor: number): IAutoMovieDirection {
  if (direction.type === "held")
    return { ...direction, value: scaleScalar(direction.value, factor) };
  if (direction.type === "bounded")
    return {
      ...direction,
      ...(direction.least !== undefined && { least: scaleScalar(direction.least, factor) }),
      ...(direction.most !== undefined && { most: scaleScalar(direction.most, factor) }),
    };
  return direction;
}

function scaleScalar(value: IAutoMovieStagingScalar, factor: number): IAutoMovieStagingScalar {
  return typeof value !== "number" && "keys" in value
    ? {
        ...value,
        keys: value.keys.map((key) => ({
          ...key,
          value: scaleNumber(key.value, factor),
          ...(key.rate !== undefined && { rate: scaleNumber(key.rate, factor) }),
        })),
      }
    : scaleNumber(value, factor);
}

function scaleNumber(value: IAutoMovieStagingNumber, factor: number): IAutoMovieStagingNumber {
  if (typeof value === "number") return value * factor;
  switch (value.type) {
    case "sum":
      // A power changes the unit of the terms, so there the finished value grows as a whole.
      return value.power === undefined || value.power === 1
        ? { ...value, terms: value.terms.map((term) => scaleTerm(term, factor)) }
        : { ...value, by: [...(value.by ?? []), { terms: [{ value: factor }] }] };
    case "table":
      return {
        ...value,
        rows: value.rows.map((row) => ({ ...row, value: row.value * factor })),
        ...(value.otherwise !== undefined && { otherwise: value.otherwise * factor }),
      };
    case "drawn":
      // The spread of a lognormal draw is that of its logarithm, which has no unit.
      return {
        ...value,
        mean: value.mean * factor,
        ...(value.law !== "lognormal" && { deviation: value.deviation * factor }),
        ...(value.most !== undefined && { most: value.most * factor }),
      };
    case "shared":
      return { ...value, number: scaleNumber(value.number, factor) };
    case "length":
    case "pendulum":
    case "range":
      return value;
  }
}

function scaleTerm(
  term: IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>,
  factor: number,
): IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber> {
  const { value } = term;
  if (typeof value === "number") return { ...term, value: value * factor };
  switch (value.type) {
    case "least":
    case "greatest": {
      const [first, ...rest] = value.terms;
      const scaled = (
        one: IAutoMovieNumberSum.IScaled<IAutoMovieStagingNumber>,
      ): IAutoMovieNumberSum.IScaled<IAutoMovieStagingNumber> => ({
        ...one,
        value: scaleNumber(one.value, factor),
      });
      return { ...term, value: { ...value, terms: [scaled(first), ...rest.map(scaled)] } };
    }
    case "drawn":
    case "length":
    case "pendulum":
    case "range":
    case "shared":
    case "sum":
    case "table":
      return { ...term, value: scaleNumber(value, factor) };
  }
}
