import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingPredicate,
} from "@automovie/interface";

import { AutoMovieKinematicsStatementResolving } from "../../services/AutoMovieKinematicsStatementResolving";
import { acceptStaged } from "./acceptStaged";

/** A question about the crane over the time from its first moment to the end, resolved. */
export function askBoom(staging: IAutoMovieResolvedStaging, that: IAutoMovieStagingPredicate): IAutoMovieResolvedStatement {
  return acceptStaged(AutoMovieKinematicsStatementResolving.resolve({
    staging,
    statement: {
      type: "condition", id: "asked", location: staging.staging.location, that,
      when: { type: "interval", from: { type: "instant", id: "start" }, to: null },
    },
  }));
}
