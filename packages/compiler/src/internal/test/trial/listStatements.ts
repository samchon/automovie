import type { IAutoMovieStagingStatement } from "@automovie/interface";

/** All statements of a list with those inside its groups and its cycles. */
export function listStatements(statements: readonly IAutoMovieStagingStatement[]): readonly IAutoMovieStagingStatement[] {
  return statements.flatMap((statement) => {
    switch (statement.type) {
      case "group":
        return [statement, ...listStatements(statement.statements)];
      case "cycle":
        return [statement, ...statement.members.flatMap((member) => listStatements(member.statements))];
      default:
        return [statement];
    }
  });
}
