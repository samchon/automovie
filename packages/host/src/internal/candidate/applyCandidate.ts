import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { AutoMovieHostCandidate } from "../../candidate/AutoMovieHostCandidate";
import type { IAutoMovieHostCandidateChange } from "../../candidate/IAutoMovieHostCandidateChange";
import type { IAutoMovieHostCandidateRate } from "../../candidate/IAutoMovieHostCandidateRate";
import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import { parseJsonFile } from "../file/parseJsonFile";
import { readErrorCode } from "../file/readErrorCode";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { assertCandidateRecord } from "./assertCandidateRecord";
import { rateCandidates } from "./rateCandidates";
import { readCandidateFile } from "./readCandidateFile";
import { readCandidateOutcome } from "./readCandidateOutcome";
import { updateCandidateRecord } from "./updateCandidateRecord";

export async function applyCandidate(
  props: AutoMovieHostCandidate.IRunProps,
): Promise<
  IAutoMovieHostCandidateRate[] | AutoMovieHostCandidate.IChangeReceipt
> {
  const root: string = path.resolve(props.root);
  const command: AutoMovieHostCandidate.IOperation = props.operation;
  if (command.type === "rate") {
    const records: IAutoMovieHostCandidateRecord[] = await Promise.all(
      command.records.map(
        async (file: string): Promise<IAutoMovieHostCandidateRecord> =>
          parseJsonFile(
            await readFile(path.resolve(root, file), "utf8"),
            file,
          ) as IAutoMovieHostCandidateRecord,
      ),
    );
    for (const [index, record] of records.entries())
      assertCandidateRecord(record, command.records[index]!);
    return rateCandidates(records);
  }
  const file: string = readProductionLayout(root).candidate(command.output);
  const change: IAutoMovieHostCandidateChange =
    command.type === "change"
      ? command.change
      : {
          type: "present",
          candidate: {
            ...(await readCandidateFile(root, command.output, command.source)),
            presentedAt: command.at,
            observed: command.observed,
            decision: command.decision,
            unresolved: command.unresolved,
            cost: command.cost,
          },
        };
  const record: IAutoMovieHostCandidateRecord = updateCandidateRecord(
    command.output,
    await readRecord(file),
    change,
  );
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(record, null, 2)}\n`);
  return {
    record: path.relative(root, file).split(path.sep).join("/"),
    outcome: readCandidateOutcome(record),
  };
}

/** A missing file is the state before intake. */
async function readRecord(
  file: string,
): Promise<IAutoMovieHostCandidateRecord | null> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
  const record = parseJsonFile(text, file) as IAutoMovieHostCandidateRecord;
  assertCandidateRecord(record, file);
  return record;
}
