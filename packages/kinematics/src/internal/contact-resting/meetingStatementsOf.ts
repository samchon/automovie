import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import { compareMeetings } from "./compareMeetings";

/** The numbers of all meetings, the one that counts over all others first. */
export function meetingStatementsOf(staging: IAutoMovieResolvedStaging): Int32Array {
  const list: compareMeetings.IStated[] = [];
  for (let number = 0; number < staging.statements.length; ++number) {
    const statement = staging.statements[number]?.statement;
    if (statement?.type === "meeting") list.push({ statement: number, rank: statement.rank, law: statement.law });
  }
  return Int32Array.from(list.sort((a, b) => compareMeetings(b, a)), ({ statement }) => statement);
}
