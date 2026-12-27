import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieStagingNumber,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

/** Reflect polar translations and axial turns in the contact frame. */
export function mirrorHolds(
  holds: IAutoMovieDirections,
  across: "x" | "z",
): IAutoMovieDirections {
  const axes = across === "x"
    ? ["x", "turnY", "turnZ"] as const
    : ["z", "turnX", "turnY"] as const;
  const result = { ...holds };
  for (const key of axes) {
    const direction: IAutoMovieDirection | undefined = holds[key];
    if (direction?.type === "held")
      result[key] = { type: "held", value: opposite(direction.value) };
    if (direction?.type === "bounded") result[key] = {
      type: "bounded",
      ...(direction.most !== undefined && { least: opposite(direction.most) }),
      ...(direction.least !== undefined && { most: opposite(direction.least) }),
    };
  }
  return result;
}

function opposite(value: IAutoMovieStagingScalar): IAutoMovieStagingScalar {
  return typeof value !== "number" && "keys" in value
    ? {
        keys: value.keys.map((key) => ({
          ...key,
          value: negative(key.value),
          ...(key.rate !== undefined && { rate: negative(key.rate) }),
        })),
      }
    : negative(value);
}

function negative(value: IAutoMovieStagingNumber): IAutoMovieStagingNumber {
  if (typeof value === "number") return 0 - value;
  if (value.type === "sum")
    return { ...value, by: [...(value.by ?? []), { terms: [{ value: -1 }] }] };
  if (value.type === "table") return {
    ...value, rows: value.rows.map((row) => ({ ...row, value: 0 - row.value })),
    ...(value.otherwise !== undefined && { otherwise: 0 - value.otherwise }),
  };
  if (value.type === "length" || value.type === "pendulum")
    return { ...value, share: negative(value.share) } as IAutoMovieStagingNumber;
  throw new RangeError(
    "State both sides of a hold based on a draw or joint range.",
  );
}
