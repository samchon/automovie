import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
} from "@automovie/interface";

/** A report that says of every statement that nobody looked at it. */
export function untestedReport(
  staging: IAutoMovieResolvedStaging,
  motion: IAutoMovieStagedMotion,
): IAutoMovieStagingReport {
  const { id, report: asked = [] } = staging.staging;
  return {
    type: "staging-report",
    staging: id,
    motion: motion.digest,
    asked,
    statements: staging.statements.map(({ address, location, statement }) => ({
      statement: address,
      location,
      ...((statement.type === "goal" || statement.type === "condition") && !statement.required && { wish: true }),
      answers: [
        {
          interval: motion.interval,
          part: null,
          outcome: { type: "untested", missing: "a report of this movement" },
          worst: null,
        },
      ],
      unread: [],
      assumed: [],
      removed: null,
    })),
    corrections: asked.includes("corrections") ? [] : null,
    limits: [],
    pairs: [],
    comfort: asked.includes("comfort") ? [] : null,
    rounds: [],
  };
}
