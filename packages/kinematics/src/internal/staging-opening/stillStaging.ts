import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** The same staging with some statements asking for no speed at their moments. */
export function stillStaging(
  staging: IAutoMovieResolvedStaging,
  statements: readonly number[],
): IAutoMovieResolvedStaging {
  const still = (
    resolved: IAutoMovieResolvedStatement,
  ): IAutoMovieResolvedStatement => {
    const { statement } = resolved;
    if (
      statement.type === "goal" &&
      statement.aim.type === "frame" &&
      statement.aim.velocity !== undefined
    ) {
      const { linear, angular } = statement.aim.velocity;
      return {
        ...resolved,
        statement: {
          ...statement,
          aim: {
            ...statement.aim,
            velocity: {
              ...(linear === undefined ? {} : { linear: { x: 0, y: 0, z: 0 } }),
              ...(angular === undefined ? {} : { angular: { x: 0, y: 0, z: 0 } }),
            },
          },
        },
      };
    }
    if (statement.type === "keys")
      return {
        ...resolved,
        statement: {
          ...statement,
          keys: statement.keys.map((key) => ({
            ...key,
            values: key.values.map((one) => (one.rate === undefined ? one : { ...one, rate: 0 })),
          })),
        },
      };
    if (statement.type !== "relation") return resolved;
    return {
      ...resolved,
      statement: {
        ...statement,
        ...(statement.begin?.speed === undefined ? {} : { begin: { ...statement.begin, speed: 0 } }),
        ...(statement.end?.speed === undefined ? {} : { end: { ...statement.end, speed: 0 } }),
      },
    };
  };
  return {
    ...staging,
    statements: staging.statements.map(
      (one, number) => (statements.includes(number) ? still(one) : one),
    ),
  };
}
