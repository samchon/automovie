import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { StatementAsk } from "../statement-measuring/StatementAsk";

/** State the law of a tie as what it remembers leaves it. A tie that remembers nothing binds all the time. */
export function bindTie(
  { tie, holds }: Pick<ITieAsk, "tie" | "holds">,
  tied: AutoMovieKinematicsStatementMeasuring.ITied | null,
): ITieAsk {
  const law = tied === null
    ? tie.rig.couplings[0]!
    : tied.state.engaged
      ? AutoMovieGeometryRigRoomOperations.engageTies(tie.rig, [tied.state]).couplings[0]!
      : null;
  return {
    type: "tie",
    tie,
    holds,
    law: law as ITieAsk["law"],
    around: tied?.values ?? null,
  };
}

type ITieAsk = Extract<StatementAsk, { readonly type: "tie" }>;
